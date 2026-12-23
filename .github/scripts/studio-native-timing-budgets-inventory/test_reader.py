"""Run these inventory authorization controls with the Studio's Python interpreter."""

import os
from pathlib import Path
import runpy
import unittest
from unittest.mock import patch

# These controls supply their own process identities on the hosted PR runner.
with patch("ctypes.CDLL"):
    READER = runpy.run_path(str(Path(__file__).with_name("serve.py")))


class ManagedInventory(unittest.TestCase):
    def test_native_reader_preserves_utf8_and_discards_the_job_environment(self):
        args = ["-axo", "pid=,ppid=,command="]
        row = "41 1 測定-é\n".encode()
        with patch("subprocess.check_output", return_value=row) as read:
            self.assertEqual(READER["native"](args), row)
        self.assertEqual(read.call_args.args[0], ["/bin/ps", *args])
        self.assertEqual(read.call_args.kwargs["env"], {"LC_ALL": "en_US.UTF-8"})

    def test_only_numeric_measurement_results_leave_the_host(self):
        result = READER["measurement_result"]
        processes = b"31 1 clang++ private-argument\n40 30 worker\n"
        with patch.object(os, "getpgid", return_value=40), patch.dict(
                result.__globals__, process=lambda _: (40, 1), native=lambda _: processes):
            with patch("subprocess.check_output", return_value=b"[31]") as classifier:
                self.assertEqual(result("contenders", 0, 99), b"[31]")
                self.assertEqual(classifier.call_args.kwargs["input"], processes)
            with patch("subprocess.check_output", return_value=b"[99, 101]"):
                self.assertEqual(result("leftovers", 40, 99), b"[101]")
            with patch("subprocess.check_output", return_value=b'["private-argument"]'):
                with self.assertRaises(ValueError):
                    result("contenders", 0, 99)
            with self.assertRaises(ValueError):
                result("leftovers", 41, 99)
            with self.assertRaises(ValueError):
                result("parents", 0, 99)

    def test_only_the_active_measure_step_matches(self):
        detail = dict(id=7, run_attempt=1, status="in_progress", event="schedule",
                      path=".github/workflows/native-timing-budgets.yml", head_branch="main",
                      head_repository={"full_name": "thestralui/ThestralUI"})
        job = dict(run_id=7, status="in_progress", runner_id=21, runner_name="a107-studio",
                   labels=["native-timing-budgets"], name="measurement (browser)", steps=[])
        active = READER["active_job"]

        def github(url):
            return {"jobs": [job]} if "/jobs?" in url else detail

        with patch.dict(active.__globals__, github=github):
            for name, status, expected in [
                ("Prepare", "in_progress", False), ("Measure", "queued", False),
                ("Measure", "in_progress", "browser"), ("Measure", "completed", False),
            ]:
                job["steps"] = [dict(name=name, status=status)]
                self.assertEqual(active("7", "1"), expected)
            job["steps"] = [dict(name="Measure", status="in_progress")]
            detail.update(event="workflow_dispatch", path=".github/workflows/gate-suite.yml",
                          head_sha="a" * 40, referenced_workflows=[
                              dict(path="thestralui/ThestralUI/.github/workflows/native-timing-budgets.yml@main",
                                   sha="a" * 40)
                          ])
            job["name"] = "native-timing / measurement (low-end)"
            self.assertEqual(active("7", "1"), "low-end")
            detail["head_branch"] = "topic"
            self.assertFalse(active("7", "1"))
            detail["head_branch"] = "main"
            detail["referenced_workflows"][0]["sha"] = "b" * 40
            self.assertFalse(active("7", "1"))

    def test_authority_follows_one_leader_and_its_lifetime(self):
        # Worker 30 owns leader 40 and a separate step 41. PID 60 is a child of leader 40.
        groups = {20: (1, 20), 25: (20, 25), 30: (25, 30), 40: (30, 40), 41: (30, 41),
                  50: (40, 50), 51: (41, 51), 60: (40, 60), 61: (60, 61)}
        paths = {25: READER["RUNNER"] / "Runner.Listener", 30: READER["RUNNER"] / "Runner.Worker"}
        authorize = READER["authorization"]
        with patch.dict(authorize.__globals__, process=groups.__getitem__,
                        executable=lambda pid: paths.get(pid, READER["INSTALL"] / "timing-state"),
                        measurement_profile=lambda pid, *_: "browser" if pid == 40 else None,
                        active_job=lambda *_: "browser"):
            allow = authorize(20, 20, True)
            self.assertFalse(allow(50, "contenders", 0, "7", "1"))
            self.assertFalse(allow(50, "group", 50, "7", "1"))
            self.assertFalse(allow(51, "group", 41, "7", "1"))
            self.assertTrue(allow(50, "group", 40, "7", "1"))
            self.assertTrue(allow(61, "contenders", 0, "7", "1"))
            self.assertFalse(allow(61, "contenders", 0, "8", "1"))
            self.assertFalse(allow(51, "leftovers", 0, "7", "1"))
            groups[60] = (1, 60)
            self.assertFalse(allow(61, "leftovers", 0, "7", "1"))
            groups[40] = (30, 4040)
            self.assertFalse(allow(50, "group", 40, "7", "1"))

    def test_leader_requires_the_native_measurement_invocation(self):
        profile = READER["measurement_profile"]
        expected = os.fsencode(f'{READER["BUN"]} {READER["MEASURE"]} browser '
                               f'{READER["WORK"]}/_temp/native-timing-budgets-browser-7-1')
        with patch.dict(profile.__globals__, executable=lambda _: READER["BUN"],
                        native=lambda _: b"40 30 " + expected + b"\n"):
            with patch.object(os, "getpgid", return_value=40):
                self.assertEqual(profile(40, "7", "1"), "browser")
                self.assertIsNone(profile(40, "8", "1"))
            with patch.object(os, "getpgid", return_value=30):
                self.assertIsNone(profile(40, "7", "1"))


if __name__ == "__main__":
    unittest.main()
