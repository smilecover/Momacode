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

from versioning import FILES, git, next_version, read_version, release_commit, write_version

PLAN = Path(__file__).with_name("plan.py").resolve()


class VersionTests(unittest.TestCase):
    def test_numeric_order_and_manual_version(self):
        tags = ["v0.6.9", "v0.6.10", "v1.0.0-rc.1", "other"]
        self.assertEqual(next_version("0.6.9", tags), "0.6.11")
        self.assertEqual(next_version("0.7.0", tags), "0.7.0")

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
        write_version(read_version(), "0.6.1")
        git("add", *FILES)
        git("commit", "-m", "base")
        git("tag", "v0.6.1")
        self.push()

    def push(self):
        git("commit", "--allow-empty", "-m", "change")
        git("push", "origin", "main", "--tags")
        self.source = git("rev-parse", "HEAD")

    def plan(self, number="101", **overrides):
        env = dict(GITHUB_EVENT_NAME="push", GITHUB_REF="refs/heads/main", GITHUB_REF_TYPE="branch",
                   GITHUB_SHA=self.source, GITHUB_RUN_ID=number, GITHUB_RUN_ATTEMPT="1",
                   GITHUB_OUTPUT="output", PLATFORM="all", PUBLISH="false", APPLE_RUNNER="auto",
                   RELEASE_ONLY="", REUSE_RUN="", SIMULATOR_TAG="")
        Path("output").write_text("")
        with patch.dict(os.environ, env | overrides):
            runpy.run_path(str(PLAN))
        return dict(line.split("=", 1) for line in Path("output").read_text().splitlines())

    def test_auto_tag_retry_and_next_push(self):
        first = self.plan()
        self.assertEqual((first["publish"], first["build"], first["tag"]), ("true", "true", "v0.6.2"))
        self.assertEqual(first["version"], read_version())
        self.assertEqual(first["commit"], git("rev-parse", "v0.6.2^{commit}"))
        self.assertEqual(first["commit"], git("ls-remote", "origin", "refs/heads/main").split()[0])
        self.assertEqual(set(git("diff", "--name-only", self.source, first["commit"]).splitlines()), set(FILES))
        self.assertEqual(release_commit("101", self.source), ("v0.6.2", first["commit"]))
        self.assertTrue(json.loads(first["matrix"])["include"])
        git("checkout", "--detach", self.source)
        self.assertEqual(self.plan(), first)
        git("checkout", "main")
        self.push()
        self.assertEqual(self.plan("102")["version"], "0.6.3")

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
        path = Path("package.json")
        path.write_text(path.read_text().replace('"0.6.1"', '"0.6.7"'))
        with self.assertRaises(SystemExit):
            self.plan()
        self.assertEqual(git("tag"), "v0.6.1")


if __name__ == "__main__":
    unittest.main()
