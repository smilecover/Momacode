"""Use package.json as the release version. Only a version increase publishes."""
import json
import os
from pathlib import Path
import re
import subprocess
import tomllib


FILES = ("package.json", "src-tauri/tauri.conf.json", "src-tauri/Cargo.toml", "src-tauri/Cargo.lock")
STABLE = r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)"
TAG = rf"v{STABLE}(?:-(?:alpha|beta|rc)\.[0-9]+)?"


def git(*args):
    return subprocess.check_output(["git", *args], text=True, encoding="utf-8").strip()


def versions():
    package, config, cargo, lock = (Path(name).read_text(encoding="utf-8") for name in FILES)
    version = json.loads(package)["version"]
    app, = [p for p in tomllib.loads(lock)["package"] if p["name"] == "momacode"]
    if not re.fullmatch(STABLE, version):
        raise SystemExit("Expected a numeric project version")
    return version, json.loads(config)["version"], tomllib.loads(cargo)["package"]["version"], app["version"]


def read_version():
    values = versions()
    if len(set(values)) != 1:
        raise SystemExit("Mismatched npm, Tauri or Cargo version")
    return values[0]


def should_publish(current, before, tags):
    def numbers(version):
        return tuple(map(int, version.split(".")))

    if current == before:
        return False
    stable = [numbers(t[1:]) for t in tags if re.fullmatch("v" + STABLE, t)]
    if numbers(current) <= max([numbers(before), *stable]):
        raise SystemExit("Choose a package.json version higher than the previous version and all stable tags")
    return True


def sync_version():
    new, *native = versions()
    patterns = [
        r'^(\s*"version"\s*:\s*")',
        r'^(\[package\]\s+name = "momacode"\s+version = ")',
        r'^(\[\[package\]\]\s+name = "momacode"\s+version = ")',
    ]
    updated = {}
    for name, prefix, old in zip(FILES[1:], patterns, native):
        if old == new:
            continue
        path = Path(name)
        text = path.read_bytes().decode("utf-8")
        result, count = re.subn(prefix + re.escape(old) + '"', rf'\g<1>{new}"', text, flags=re.M)
        if count != 1:
            raise SystemExit(f"Expected exactly one app version in {name}")
        updated[path] = result
    for path, text in updated.items():
        path.write_bytes(text.encode("utf-8"))
    if read_version() != new:
        raise SystemExit("Unable to synchronize app versions")
    return list(map(str, updated))


def release_commit(run_id, source):
    """Resolve the same version on retries and on release_only recovery."""
    marker = f"Momacode Actions run {run_id} from {source}"
    tags = git("for-each-ref", "--format=%(refname:short) %(contents:subject)", "refs/tags/v*")
    for line in tags.splitlines():
        tag, _, subject = line.partition(" ")
        if subject == marker and re.fullmatch("v" + STABLE, tag):
            commit = git("rev-parse", f"refs/tags/{tag}^{{commit}}")
            if commit != source and (git("rev-parse", commit + "^") != source or
                                     not set(git("diff", "--name-only", source, commit).splitlines()) <= set(FILES)):
                raise SystemExit("Unexpected changes in the automatic version commit")
            return tag, commit
    return None


def prepare_main():
    """Return (build, publish) for the pushed revision."""
    source = git("rev-parse", "HEAD")
    if source != os.environ["GITHUB_SHA"]:
        raise SystemExit("Expected the exact pushed commit")
    run_id = os.environ["GITHUB_RUN_ID"]
    previous = release_commit(run_id, source)
    if previous:
        tag, commit = previous
        git("checkout", "--detach", commit)
        if tag != "v" + read_version():
            raise SystemExit("Tag does not match its version commit")
        return True, True
    if any(re.fullmatch(TAG, tag) for tag in git("tag", "--points-at", source).splitlines()):
        print("An explicit tag already handles this push.")
        return False, False
    if git("ls-remote", "origin", "refs/heads/main").split()[0] != source:
        print("A newer push has already superseded this commit.")
        return False, False
    before = os.environ["BEFORE_SHA"]
    if not re.fullmatch(r"[0-9a-f]{40}", before) or before == "0" * 40:
        raise SystemExit("Expected the previous main commit for a version comparison")
    old = json.loads(git("show", before + ":package.json"))["version"]
    version = versions()[0]
    if not should_publish(version, old, git("tag", "--list", "v*").splitlines()):
        print(f"package.json version {version} is unchanged. Build only.")
        return True, False
    tag = "v" + version
    identity = ("-c", "user.name=github-actions[bot]",
                "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com")
    changed = sync_version()
    if changed:
        git(*identity, "commit", "-m", f"Momacode {tag}", "--", *changed)
    git(*identity, "tag", "-a", tag, "-m", f"Momacode Actions run {run_id} from {source}")
    # Fast-forward only. A racing push or an existing tag rejects both refs.
    git("push", "--atomic", "origin", "HEAD:refs/heads/main", f"refs/tags/{tag}")
    print(f"Created {tag} at {git('rev-parse', 'HEAD')}")
    return True, True
