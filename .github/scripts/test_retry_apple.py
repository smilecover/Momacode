"""Offline checks for the privileged, bounded workflow_run handler."""
import json
import unittest
from unittest.mock import patch

from retry_apple import eligible, recover, unassigned

REPO = "owner/project"
RUN = {
    "id": 32, "run_attempt": 1, "status": "completed", "conclusion": "failure",
    "event": "push", "head_branch": "main", "head_repository": {"full_name": REPO},
    "path": ".github/workflows/installers.yml", "html_url": "https://github.com/owner/project/actions/runs/32",
}
JOB = {
    "name": "iOS-simulator-arm64", "labels": ["macos-26"], "conclusion": "cancelled",
    "runner_id": 0, "runner_name": "", "steps": [],
}


class RecoveryTests(unittest.TestCase):
    def test_only_failed_trusted_runs(self):
        self.assertTrue(eligible(RUN, REPO))
        self.assertTrue(eligible(RUN | dict(event="workflow_dispatch", run_attempt=2), REPO))
        self.assertTrue(eligible(RUN | dict(head_branch="v1.2.3-rc.1"), REPO))
        for change in (
            dict(conclusion="cancelled"), dict(conclusion="success"), dict(status="queued"),
            dict(run_attempt=3), dict(event="pull_request"), dict(head_branch="topic"),
            dict(head_repository={"full_name": "fork/project"}), dict(path="other.yml"),
        ):
            self.assertFalse(eligible(RUN | change, REPO), change)

    def test_never_retry_a_real_build_or_a_mixed_failure(self):
        for change in (
            dict(name="Android"), dict(labels=["ubuntu-24.04"]), dict(runner_id=17),
            dict(runner_name="Hosted Agent"), dict(steps=[{"name": "Set up job"}]),
            dict(conclusion="timed_out"), dict(steps=None),
        ):
            self.assertEqual(unassigned([JOB, JOB | change]), [], change)

    @patch("retry_apple.time.sleep")
    @patch("retry_apple.subprocess.run")
    @patch("retry_apple.subprocess.check_output")
    def test_only_failed_jobs_and_no_stale_retries(self, read, launch, sleep):
        jobs = [JOB, JOB | dict(name="macOS-universal", conclusion="failure"),
                {"name": "Web", "conclusion": "success"}, {"name": "release", "conclusion": "skipped"}]
        data = dict(jobs=jobs, total_count=len(jobs))
        read.side_effect = [json.dumps(data), json.dumps(RUN)]
        recover(RUN, REPO)
        sleep.assert_called_once_with(30)
        launch.assert_called_once_with([
            "gh", "api", "--method", "POST", "repos/owner/project/actions/runs/32/rerun-failed-jobs"
        ], check=True)
        launch.reset_mock()
        read.side_effect = [json.dumps(data), json.dumps(RUN | dict(run_attempt=2))]
        recover(RUN, REPO)
        read.side_effect = [json.dumps(data | dict(total_count=101))]
        recover(RUN, REPO)
        recover(RUN | dict(run_attempt=3), REPO)
        launch.assert_not_called()
