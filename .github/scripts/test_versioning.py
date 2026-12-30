"""Offline checks using a temporary Git remote. No calls to GitHub."""
from contextlib import chdir
import json
import os
from pathlib import Path
import runpy
import shutil
import tempfile
import unittest
from unittest.mock import patch

from versioning import FILES, git, read_version, release_commit, should_publish, sync_version

PLAN = Path(__file__).with_name("plan.py").resolve()


class VersionTests(unittest.TestCase):
    def test_numeric_order_and_manual_version(self):
        tags = ["v0.6.9", "v0.6.10", "v1.0.0-rc.1", "other"]
        self.assertTrue(should_publish("0.6.11", "0.6.10", tags))
        self.assertTrue(should_publish("0.7.0", "0.6.10", tags))
        self.assertFalse(should_publish("0.6.10", "0.6.10", tags))
        with self.assertRaises(SystemExit):
            should_publish("0.6.9", "0.6.10", tags)
        with self.assertRaises(SystemExit):
            should_publish("0.6.10", "0.6.9", tags)

    def setUp(self):
        original = Path.cwd()
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.enterContext(chdir(temp.name))
        git("init", "--bare", "-b", "main", "origin.git")
        git("init", "-b", "main", "work")
        self.enterContext(chdir("work"))
        git("config", "user.email", "test@example.invalid")
        git("config", "user.name", "Version Test")
        git("config", "commit.gpgsign", "false")
        git("config", "tag.gpgsign", "false")
        git("remote", "add", "origin", str(Path("../origin.git").resolve()))
        Path("src-tauri").mkdir()
        for name in FILES:
            shutil.copyfile(original / name, name)
        self.change_package("0.6.1")
        sync_version()
        git("add", *FILES)
        git("commit", "-m", "base")
        git("tag", "v0.6.1")
        self.push()

    def change_package(self, version):
        path = Path("package.json")
        package = json.loads(path.read_text(encoding="utf-8"))
        package["version"] = version
        path.write_text(json.dumps(package), encoding="utf-8")

    def push(self, version=None):
        self.before = git("rev-parse", "HEAD")
        if version:
            self.change_package(version)
            git("add", "package.json")
        git("commit", "--allow-empty", "-m", "change")
        git("push", "origin", "main", "--tags")
        self.source = git("rev-parse", "HEAD")

    def plan(self, number="101", **overrides):
        env = dict(GITHUB_EVENT_NAME="push", GITHUB_REF="refs/heads/main", GITHUB_REF_TYPE="branch",
                   GITHUB_SHA=self.source, GITHUB_RUN_ID=number, GITHUB_RUN_ATTEMPT="1",
                   GITHUB_OUTPUT="output", BEFORE_SHA=self.before, PLATFORM="all", PUBLISH="false", APPLE_RUNNER="auto",
                   RELEASE_ONLY="", REUSE_RUN="", SIMULATOR_TAG="")
        Path("output").write_text("")
        with patch.dict(os.environ, env | overrides):
            runpy.run_path(str(PLAN))
        return dict(line.split("=", 1) for line in Path("output").read_text().splitlines())

    def test_auto_tag_retry_and_next_push(self):
        self.push("0.6.2")
        first = self.plan()
        self.assertEqual((first["publish"], first["build"], first["tag"]), ("true", "true", "v0.6.2"))
        self.assertEqual(first["version"], read_version())
        self.assertEqual(first["commit"], git("rev-parse", "v0.6.2^{commit}"))
        self.assertEqual(first["commit"], git("ls-remote", "origin", "refs/heads/main").split()[0])
        self.assertEqual(set(git("diff", "--name-only", self.source, first["commit"]).splitlines()), set(FILES[1:]))
        self.assertEqual(release_commit("101", self.source), ("v0.6.2", first["commit"]))
        self.assertTrue(json.loads(first["matrix"])["include"])
        git("checkout", "--detach", self.source)
        self.assertEqual(self.plan(), first)
        git("checkout", "main")
        self.push("0.8.0")
        self.assertEqual(self.plan("102")["version"], "0.8.0")

    def test_unchanged_builds_without_publishing(self):
        result = self.plan()
        self.assertEqual((result["build"], result["publish"]), ("true", "false"))
        self.assertEqual(git("rev-parse", "HEAD"), self.source)
        self.assertEqual(git("tag"), "v0.6.1")

    def test_apple_hosts_and_simulator_architectures(self):
        def targets(runner):
            result = self.plan(GITHUB_EVENT_NAME="workflow_dispatch", APPLE_RUNNER=runner)
            return {item["id"]: item for item in json.loads(result["matrix"])["include"]}

        auto = targets("auto")
        self.assertEqual(len(auto), 11)
        for name in ("macOS-universal", "iOS-device-unsigned"):
            self.assertTrue(auto[name]["runner"].endswith("-intel"))
            self.assertEqual(auto[name]["alternate"], "macos-26")
        self.assertEqual(auto["iOS-device-unsigned"]["target"], "aarch64")
        for label in ("auto", "macos-15", "macos-26", "macos-15-intel", "macos-26-intel"):
            selection = targets(label)
            for arch in ("arm64", "x86_64"):
                item = selection["iOS-simulator-" + arch]
                for key in ("runner", "alternate"):
                    if key in item:
                        self.assertEqual(item[key].endswith("-intel"), arch == "x86_64")
            if label != "auto":
                self.assertEqual(selection["macOS-universal"]["runner"], label)
                self.assertNotIn("alternate", selection["iOS-device-unsigned"])
        with self.assertRaises(SystemExit):
            targets("self-hosted")

    def test_explicit_tag_and_manual_build(self):
        self.assertEqual(self.plan(GITHUB_EVENT_NAME="workflow_dispatch")["publish"], "false")
        git("tag", "v0.6.1-rc.1")
        self.assertEqual(self.plan()["build"], "false")
        tag = self.plan(GITHUB_REF="refs/tags/v0.6.1-rc.1", GITHUB_REF_TYPE="tag", GITHUB_REF_NAME="v0.6.1-rc.1")
        self.assertEqual(tag["publish"], "true")
        self.assertEqual(read_version(), "0.6.1")

    def test_outdated_push_and_mismatch(self):
        old = self.source
        self.push()
        git("checkout", "--detach", old)
        self.assertEqual(self.plan(GITHUB_SHA=old)["build"], "false")
        git("checkout", "main")
        self.push("0.6.2-rc.1")
        with self.assertRaises(SystemExit):
            self.plan()
        self.assertEqual(git("tag"), "v0.6.1")


if __name__ == "__main__":
    unittest.main()
