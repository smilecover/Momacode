"""Select runner-native architectures and verify that a release matches its tag."""
import json
import os
from pathlib import Path
import re
import subprocess
import tomllib


def verify_source(commit, reference="HEAD"):
    # CI-only fixes must not silently change the code behind a release tag.
    subprocess.run(["git", "diff", "--exit-code", "--quiet", commit, reference,
                    "--", ".", ":(exclude).github", ":(exclude)docs", ":(exclude)README.md",
                    ":(exclude)scripts/check-installer.mjs"], check=True)


def previous_builds(run_id, release_only=False):
    """Only accept unexpired artifacts from successful jobs in a trusted run."""
    if not re.fullmatch(r"[0-9]+", run_id):
        raise SystemExit("Expected a numeric Actions run ID")
    repo = os.environ["GITHUB_REPOSITORY"]

    def api(suffix):
        return json.loads(subprocess.check_output([
            "gh", "api", f"repos/{repo}/actions/runs/{run_id}{suffix}"
        ]))

    run = api("")
    source = run["head_sha"]
    recorded = json.loads(subprocess.check_output(["git", "show", source + ":package.json"]))["version"]
    source_tag = "v" + recorded
    if not re.fullmatch(r"v\d+\.\d+\.\d+", source_tag):
        raise SystemExit("Expected a stable version")
    allowed = ("main", source_tag) if release_only else ("main",)
    if (run["head_repository"]["full_name"] != repo or run["head_branch"] not in allowed
            or run["event"] not in ("push", "workflow_dispatch")
            or run["path"] != ".github/workflows/installers.yml"):
        raise SystemExit("Expected an installer run on main or its version tag")
    subprocess.run(["git", "merge-base", "--is-ancestor", source, "HEAD"], check=True)
    verify_source(source, "refs/tags/" + source_tag if release_only else "HEAD")
    passed = {j["name"] for j in api("/jobs?per_page=100")["jobs"] if j["conclusion"] == "success"}
    available = {a["name"] for a in api("/artifacts?per_page=100")["artifacts"] if not a["expired"]}
    return recorded, passed & available


targets = [
    ("windows", "Windows-x64", "windows-2025", "x86_64-pc-windows-msvc"),
    ("windows", "Windows-arm64", "windows-2025", "aarch64-pc-windows-msvc"),
    ("windows", "Windows-x86", "windows-2025", "i686-pc-windows-msvc"),
    ("android", "Android", "ubuntu-24.04", ""),
    ("linux", "Linux-x64", "ubuntu-24.04", ""),
    ("linux", "Linux-arm64", "ubuntu-24.04-arm", ""),
    ("macos", "macOS-universal", "macos-26", ""),
    ("ios", "iOS-device-unsigned", "macos-26", "aarch64"),
    ("ios", "iOS-simulator-arm64", "macos-26", "aarch64-sim"),
    ("ios", "iOS-simulator-x86_64", "macos-15-intel", "x86_64"),
    ("web", "Web", "ubuntu-24.04", ""),
]

platform = os.environ["PLATFORM"]
matrix = [dict(platform=p, id=name, runner=runner, target=t)
          for p, name, runner, t in targets if platform in ("all", p)]
if not matrix:
    raise SystemExit("Unknown platform")
apple_runner = os.environ.get("APPLE_RUNNER", "auto")
if apple_runner != "auto":
    if apple_runner not in ("macos-15-intel", "macos-26-intel", "macos-15", "macos-26"):
        raise SystemExit("Unknown Apple runner")
    for item in matrix:
        if item["platform"] in ("macos", "ios") and not item["id"].startswith("iOS-simulator-"):
            item["runner"] = apple_runner

# Simulator binaries follow the host architecture in Tauri's Xcode build phase.
# Allow a failed supplement to be retried independently of a published release.
supplement = os.environ.get("SIMULATOR_TAG", "")
if supplement:
    if (os.environ["GITHUB_REF"] != "refs/heads/main" or os.environ["GITHUB_EVENT_NAME"] != "workflow_dispatch"
            or not re.fullmatch(r"v\d+\.\d+\.\d+(-(alpha|beta|rc)\.\d+)?", supplement)
            or os.environ.get("PUBLISH") == "true" or os.environ.get("RELEASE_ONLY") or os.environ.get("REUSE_RUN")):
        raise SystemExit("Select main and an existing release tag without other recovery options")
    ref = "refs/tags/" + supplement
    subprocess.run(["git", "merge-base", "--is-ancestor", ref, "HEAD"], check=True)
    release = json.loads(subprocess.check_output([
        "gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/releases/tags/{supplement}"
    ]))
    version = json.loads(subprocess.check_output(["git", "show", ref + ":package.json"]))["version"]
    name = f"Momacode-{version}-iOS-simulator-x86_64.app.zip"
    if (release["draft"] or release["tag_name"] != supplement or version != supplement[1:].split("-")[0]
            or any(asset["name"] in (name, name + ".sha256") for asset in release["assets"])):
        raise SystemExit("Missing release, incorrect version or existing simulator asset")
    with open(os.environ["GITHUB_OUTPUT"], "a") as f:
        print("build=false", "publish=false", "version=" + version, "tag=" + supplement, sep="\n", file=f)
    raise SystemExit(0)

version = json.loads(Path("package.json").read_text())["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+", version):
    raise SystemExit("Expected a numeric project version")
cargo = tomllib.loads(Path("src-tauri/Cargo.toml").read_text())
lock = tomllib.loads(Path("src-tauri/Cargo.lock").read_text())
app = next(p for p in lock["package"] if p["name"] == "momacode")
config = json.loads(Path("src-tauri/tauri.conf.json").read_text())
if not version == config["version"] == cargo["package"]["version"] == app["version"]:
    raise SystemExit("Mismatched npm, Tauri or Cargo version")

tag = "v" + version
publish = False
if os.environ["GITHUB_EVENT_NAME"] == "push" and os.environ["GITHUB_REF_TYPE"] == "tag":
    tag = os.environ["GITHUB_REF_NAME"]
    if not re.fullmatch("v" + re.escape(version) + r"(-(alpha|beta|rc)\.\d+)?", tag):
        raise SystemExit("Use vX.Y.Z or vX.Y.Z-rc.N with the current project version")
    publish = True
elif os.environ.get("PUBLISH") == "true":
    if platform != "all" or os.environ["GITHUB_REF"] != "refs/heads/main":
        raise SystemExit("Recovery requires main and all targets")
    verify_source("refs/tags/" + tag)
    publish = True

reuse = os.environ.get("REUSE_RUN", "")
release_only = os.environ.get("RELEASE_ONLY", "")
if release_only:
    if (os.environ["GITHUB_REF"] != "refs/heads/main" or os.environ["GITHUB_EVENT_NAME"] != "workflow_dispatch"
            or platform != "all" or reuse or publish):
        raise SystemExit("Choose main and all, without any other recovery option")
    version, verified = previous_builds(release_only, True)
    tag = "v" + version
    missing = {item["id"] for item in matrix} - verified - {"iOS-simulator-x86_64"}
    if missing:
        raise SystemExit(f"Required verified builds missing: {missing}")
    publish = True
elif reuse:
    if not publish or os.environ["GITHUB_EVENT_NAME"] != "workflow_dispatch":
        raise SystemExit("Reuse is only available during explicit release recovery")
    _, verified = previous_builds(reuse)
    # Always rebuild Web as a fast smoke check, and keep a non-empty matrix.
    for item in matrix:
        if item["id"] in verified and item["platform"] != "web":
            item["reuse"] = True
            item["runner"] = "ubuntu-24.04"

if publish:
    matrix = [item for item in matrix if item["id"] != "iOS-simulator-x86_64"]

with open(os.environ["GITHUB_OUTPUT"], "a") as f:
    # A tag push builds every platform. Avoid compiling the same revision twice.
    branch_push = os.environ["GITHUB_EVENT_NAME"] == "push" and os.environ["GITHUB_REF_TYPE"] == "branch"
    tags = subprocess.check_output(["git", "tag", "--points-at", "HEAD"], text=True).splitlines()
    duplicate = branch_push and any(re.fullmatch("v" + re.escape(version) + r"(-(alpha|beta|rc)\.\d+)?", t) for t in tags)
    print("build=" + str(not duplicate and not release_only).lower(), file=f)
    print("version=" + version, "tag=" + tag, "publish=" + str(publish).lower(),
          "matrix=" + json.dumps({"include": matrix}), sep="\n", file=f)
