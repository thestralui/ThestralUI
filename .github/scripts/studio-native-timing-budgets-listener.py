"""Verify the active Studio timing listener before using its inherited policy."""

import ctypes
import os
from pathlib import Path
import re
import subprocess
import sys


ROOT = Path("/Users/AI-Test/bs-test/a107")
RUNNER = ROOT / "actions-runner"
DERIVED = ROOT / "derived" / RUNNER.name
WORK = RUNNER / "_work"
PROC_PIDT_SHORTBSDINFO = 13
SANDBOX_FILTER_PATH = 1

proc = ctypes.CDLL("/usr/lib/libproc.dylib")
proc.proc_pidpath.argtypes = [ctypes.c_int, ctypes.c_void_p, ctypes.c_uint32]
proc.proc_pidinfo.argtypes = [
    ctypes.c_int, ctypes.c_int, ctypes.c_uint64, ctypes.c_void_p, ctypes.c_int,
]
check = ctypes.CDLL("/usr/lib/libsandbox.1.dylib").sandbox_check
# Darwin varargs follow the three fixed arguments.
check.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int]


def listener_for(pid):
    path = ctypes.create_string_buffer(4096)
    # PROC_PIDT_SHORTBSDINFO returns a 64-byte record beginning with PID and PPID.
    info = (ctypes.c_uint32 * 16)()
    worker = False
    while pid > 1:
        if proc.proc_pidpath(pid, path, len(path)) <= 0:
            break
        executable = Path(os.fsdecode(path.value))
        if worker and executable == RUNNER / "bin/Runner.Listener":
            return pid
        worker = executable == RUNNER / "bin/Runner.Worker"
        size = ctypes.sizeof(info)
        if proc.proc_pidinfo(pid, PROC_PIDT_SHORTBSDINFO, 0, info, size) != size:
            break
        if info[0] != pid:
            break
        pid = info[1]
    raise SystemExit("native-timing-budgets requires a worker of the a107-studio listener.")


def darwin_directory(key):
    value = subprocess.check_output(["/usr/bin/getconf", key], text=True, env={}).strip()
    path = Path(value)
    if not path.is_absolute():
        raise SystemExit(f"Cannot locate {key}.")
    return path.resolve(strict=True)


def require_policy(pid):
    if check(pid, None, 0) != 1:
        raise SystemExit("native-timing-budgets requires an active listener sandbox.")
    peer = ROOT / "actions-runner-2/.runner"
    claim_dir = ROOT / "tmp"
    claim = claim_dir / "thestralui-native-timing-budgets.lock"
    temp = darwin_directory("DARWIN_USER_TEMP_DIR")
    cache = darwin_directory("DARWIN_USER_CACHE_DIR")
    rules = [
        (b"file-write-data", DERIVED, 0),
        (b"file-write-data", ROOT / "cache/studio-ci", 0),
        (b"file-write-data", ROOT / "ops/studio-tools/runner.sb", 1),
        (b"file-write-data", temp, 0),
        (b"file-write-data", cache, 0),
        (b"file-write-data", temp.parent, 1),
        (b"file-write-data", cache.parent, 1),
        (b"file-write-data", cache / "mds", 1),
        (b"file-read-metadata", claim_dir, 0),
        (b"file-read-data", claim_dir, 1),
        (b"file-write-data", claim_dir, 1),
        (b"file-read-data", peer, 1),
        (b"file-write-data", peer, 1),
    ]
    # Kernel path queries need an existing inode. The gate owns the exclusive create.
    if claim.exists():
        rules.extend((op, claim, 0) for op in (b"file-read-data", b"file-write-data", b"file-write-unlink"))
    for operation, path, expected in rules:
        result = check(pid, operation, SANDBOX_FILTER_PATH, ctypes.c_char_p(os.fsencode(path)))
        if result != expected:
            raise SystemExit(f"native-timing-budgets listener policy mismatch for {operation.decode()} at {path}")


def require_paths(checkout, step):
    repo = Path(checkout).resolve(strict=True)
    script = Path(step)
    if not (
        repo == Path(checkout) and repo.is_dir() and WORK in repo.parents
        and re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}(?:\.sh)?", script.name)
        and script.is_file()
        and script == script.resolve(strict=True) and script.parent == WORK / "_temp"
    ):
        raise SystemExit("native-timing-budgets requires the listener's checkout and temporary step script.")
    installed = ROOT / "ops/studio-tools/native-timing-budgets"
    for tracked, deployed in (
        (".github/scripts/studio-native-timing-budgets-listener.py", "listener.py"),
        (".github/scripts/studio-native-timing-budgets-inventory/strict.sb", "strict.sb"),
        (".github/scripts/studio-native-timing-budgets-inventory/serve.py", "serve.py"),
        (".github/scripts/studio-native-timing-budgets-inventory/timing-state.c", "timing-state.c"),
        ("tests/perf/native-timing/process-state.ts", "process-state.ts"),
    ):
        if (repo / tracked).read_bytes() != (installed / deployed).read_bytes():
            raise SystemExit(f"The installed timing tool differs from this revision: {deployed}")
    for key, path in (
        ("HOME", RUNNER / "home"),
        ("TMPDIR", DERIVED / "tmp"),
        ("DERIVED_DATA", DERIVED),
        ("SIM_SET", ROOT / "sims"),
        ("BUN_INSTALL_CACHE_DIR", ROOT / "cache/studio-ci/bun"),
        ("GITHUB_WORKSPACE", repo),
        ("RUNNER_TEMP", WORK / "_temp"),
    ):
        if Path(os.environ[key]).resolve(strict=True) != path:
            raise SystemExit(f"native-timing-budgets requires the listener's {key}.")


def require_job():
    workflow = os.environ.get("GITHUB_WORKFLOW_REF", "").partition("@")[0]
    event = os.environ.get("GITHUB_EVENT_NAME")
    directory = "thestralui/ThestralUI/.github/workflows"
    direct = workflow == directory + "/native-timing-budgets.yml" and event in ("schedule", "workflow_dispatch")
    aggregate = workflow == directory + "/gate-suite.yml" and event == "workflow_dispatch"
    if os.environ.get("GITHUB_JOB") != "measurement" or not (direct or aggregate):
        raise SystemExit("native-timing-budgets requires its scheduled or dispatched measurement job.")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("native-timing-budgets requires its checkout and Actions step script.")
    require_policy(listener_for(os.getpid()))
    require_policy(os.getpid())
    require_paths(sys.argv[1], sys.argv[2])
    require_job()
