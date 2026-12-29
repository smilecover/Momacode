"""Select runner-native architectures and verify that a release matches its tag."""
import json
import os
from pathlib import Path
import re
import subprocess
import tomllib

targets = [
    ("windows", "Windows-x64", "windows-2025", "x86_64-pc-windows-msvc"),
    ("windows", "Windows-arm64", "windows-2025", "aarch64-pc-windows-msvc"),
    ("windows", "Windows-x86", "windows-2025", "i686-pc-windows-msvc"),
    ("android", "Android", "ubuntu-24.04", ""),
    ("linux", "Linux-x64", "ubuntu-24.04", ""),
    ("linux", "Linux-arm64", "ubuntu-24.04-arm", ""),
    ("macos", "macOS-universal", "macos-15", ""),
    ("ios", "iOS-device-unsigned", "macos-15", "aarch64"),
    ("ios", "iOS-simulator-arm64", "macos-15", "aarch64-sim"),
    ("ios", "iOS-simulator-x86_64", "macos-15", "x86_64"),
    ("web", "Web", "ubuntu-24.04", ""),
]

platform = os.environ["PLATFORM"]
matrix = [dict(platform=p, id=name, runner=runner, target=t)
          for p, name, runner, t in targets if platform in ("all", p)]
if not matrix:
    raise SystemExit("Unknown platform")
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
    # Allow CI repairs without moving a signed or already public tag.
    subprocess.run(["git", "diff", "--exit-code", "--quiet", "refs/tags/" + tag, "HEAD",
                    "--", ".", ":(exclude).github", ":(exclude)docs", ":(exclude)README.md",
                    ":(exclude)scripts/check-installer.mjs"], check=True)
    publish = True

with open(os.environ["GITHUB_OUTPUT"], "a") as f:
    print("version=" + version, "tag=" + tag, "publish=" + str(publish).lower(),
          "matrix=" + json.dumps({"include": matrix}), sep="\n", file=f)
