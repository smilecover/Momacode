"""Retry a failed installer run only when Apple capacity was its sole failure."""
import json
import os
from pathlib import Path
import re
import subprocess
import time

APPLE_JOBS = {
    "macOS-universal", "iOS-device-unsigned", "iOS-simulator-arm64",
    "iOS-simulator-x86_64", "Intel iOS simulator (supplement)",
}
MAX_ATTEMPTS = 3


def eligible(run, repo):
    branch = run.get("head_branch") or ""
    trusted_ref = (
        branch == "main" and run.get("event") in ("push", "workflow_dispatch")
        or run.get("event") == "push" and
        re.fullmatch(r"v\d+\.\d+\.\d+(-(alpha|beta|rc)\.\d+)?", branch)
    )
    return bool(
        trusted_ref and (run.get("head_repository") or {}).get("full_name") == repo
        and run.get("path") == ".github/workflows/installers.yml"
        and run.get("status") == "completed" and run.get("conclusion") == "failure"
        and 1 <= run.get("run_attempt", 0) < MAX_ATTEMPTS
    )


def unassigned(jobs):
    # A manually cancelled *run* is excluded in eligible(). When GitHub
    # cannot provision a host it reports a cancelled *job* in a failed run.
    missing = []
    for job in jobs:
        if job.get("conclusion") in ("success", "skipped"):
            continue
        if (job.get("conclusion") not in ("failure", "cancelled")
                or job.get("name") not in APPLE_JOBS
                or not any(label.startswith("macos-") for label in job.get("labels", []))
                or job.get("runner_id") or job.get("runner_name") or job.get("steps") != []):
            return []
        missing.append(job["name"])
    return missing


def recover(event, repo):
    if not eligible(event, repo):
        return
    attempt = event["run_attempt"]
    path = f"repos/{repo}/actions/runs/{int(event['id'])}"

    def read(suffix=""):
        return json.loads(subprocess.check_output(["gh", "api", path + suffix]))

    result = read(f"/attempts/{attempt}/jobs?per_page=100")
    jobs = result["jobs"]
    missing = unassigned(jobs)
    if result["total_count"] != len(jobs) or not missing:
        print("No isolated Apple scheduling failure. Leaving this run unchanged.")
        return

    print("No host was assigned to:", ", ".join(missing), flush=True)
    time.sleep(30 * attempt)
    # A manual rerun may already have started while this event was queued.
    latest = read()
    if not eligible(latest, repo) or latest["run_attempt"] != attempt:
        print("Run already changed. Skipping retry.")
        return
    subprocess.run(["gh", "api", "--method", "POST", path + "/rerun-failed-jobs"], check=True)
    print(f"Requested attempt {attempt + 1}/{MAX_ATTEMPTS} for {latest['html_url']}")


if __name__ == "__main__":
    payload = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    recover(payload["workflow_run"], os.environ["GITHUB_REPOSITORY"])
