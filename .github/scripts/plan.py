"""Select runner-native architectures and verify that a release matches its tag."""
import json
import os
import re
import subprocess
from versioning import git, prepare_main, read_version, release_commit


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
    if run["event"] == "push" and run["head_branch"] == "main":
        generated = release_commit(run_id, source)
        if generated:
            source = generated[1]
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
    ("macos", "macOS-universal", "macos-26-intel", ""),
    ("ios", "iOS-device-unsigned", "macos-15-intel", "aarch64"),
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
if apple_runner not in ("auto", "macos-15-intel", "macos-26-intel", "macos-15", "macos-26"):
    raise SystemExit("Unknown Apple runner")

# A failed-jobs rerun reuses prepare's outputs. Include both labels now and
# select the alternate in runs-on, where github.run_attempt is up to date.
for item in matrix:
    if item["platform"] not in ("macos", "ios"):
        continue
    simulator = item["id"].startswith("iOS-simulator-")
    if apple_runner != "auto" and (not simulator or
            apple_runner.endswith("-intel") == (item["target"] == "x86_64")):
        item["runner"] = apple_runner
        continue
    if simulator:
        item["alternate"] = "macos-15" if item["target"] == "aarch64-sim" else "macos-26-intel"
    else:
        item["alternate"] = "macos-26"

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

branch_push = os.environ["GITHUB_EVENT_NAME"] == "push" and os.environ["GITHUB_REF"] == "refs/heads/main"
build, publish = prepare_main() if branch_push else (True, False)
version = read_version()
tag = "v" + version
if branch_push and publish and int(os.environ.get("GITHUB_RUN_ATTEMPT", "1")) > 1:
    published = subprocess.check_output([
        "gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/releases?per_page=100",
        "--paginate", "--jq", ".[] | select(.draft == false) | .tag_name"
    ], text=True).splitlines()
    if tag in published:
        print(f"{tag} is already published, skipping this retry.")
        build = publish = False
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
            item.pop("alternate", None)

if publish:
    matrix = [item for item in matrix if item["id"] != "iOS-simulator-x86_64"]

with open(os.environ["GITHUB_OUTPUT"], "a") as f:
    print("commit=" + git("rev-parse", "HEAD"), file=f)
    print("build=" + str(build and not release_only).lower(), file=f)
    print("version=" + version, "tag=" + tag, "publish=" + str(publish).lower(),
          "matrix=" + json.dumps({"include": matrix}), sep="\n", file=f)
