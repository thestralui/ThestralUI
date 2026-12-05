"""Verify the inherited Studio job sandbox before executing a device step."""

import ctypes
import os
from pathlib import Path
import subprocess
import sys


ROOT = Path("/Users/AI-Test/bs-test/a107")
RUNNERS = (ROOT / "actions-runner", ROOT / "actions-runner-2")
SANDBOX_FILTER_PATH = 1

proc = ctypes.CDLL("/usr/lib/libproc.dylib")
proc.proc_pidinfo.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_uint64, ctypes.c_void_p, ctypes.c_int]
proc_path = proc.proc_pidpath
proc_path.argtypes = [ctypes.c_int, ctypes.c_void_p, ctypes.c_uint32]
check = ctypes.CDLL("/usr/lib/libsandbox.1.dylib").sandbox_check
# Darwin varargs must follow the three fixed arguments in sandbox_check.
check.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int]


def executable(pid):
    path = ctypes.create_string_buffer(4096)
    if proc_path(pid, path, len(path)) <= 0:
        raise SystemExit("Cannot identify the Studio process.")
    return Path(os.fsdecode(path.value))


def listener_for(pid):
    # Read only this step's chain of parents from the kernel.
    info = (ctypes.c_uint32 * 16)()
    workers = {runner / "bin/Runner.Worker": runner for runner in RUNNERS}
    while pid > 1:
        runner = workers.get(executable(pid))
        size = ctypes.sizeof(info)
        if proc.proc_pidinfo(pid, 13, 0, info, size) != size or info[0] != pid:
            break
        pid = info[1]
        if runner and pid and executable(pid) == runner / "bin/Runner.Listener":
            return runner, pid
    raise SystemExit("This step requires a managed Studio worker and its listener.")


def require_profile(pid, runner):
    if check(pid, None, 0) != 1:
        raise SystemExit("The Studio process requires an active sandbox.")
    peer = next(path for path in RUNNERS if path != runner)
    system_scratch = [
        Path(subprocess.check_output(["/usr/bin/getconf", key], text=True, env={}).strip()).resolve(strict=True)
        for key in ("DARWIN_USER_TEMP_DIR", "DARWIN_USER_CACHE_DIR")
    ]
    checks = (
        (b"file-write-data", ROOT / "derived" / runner.name, 0),
        (b"file-write-data", ROOT / "ops/studio-tools/runner.sb", 1),
        (b"file-write-data", peer / ".runner", 1),
        (b"file-read-data", peer / ".runner", 1),
        *((b"file-write-data", path, 0) for path in system_scratch),
        *((b"file-write-data", path.parent, 1) for path in system_scratch),
        (b"file-write-data", system_scratch[1] / "mds", 1),
    )
    for operation, path, expected in checks:
        result = check(pid, operation, SANDBOX_FILTER_PATH, ctypes.c_char_p(os.fsencode(path)))
        if result != expected:
            raise SystemExit(f"Studio listener policy mismatch for {operation.decode()} at {path}")


def require_paths(runner, step):
    work = runner / "_work"
    derived = ROOT / "derived" / runner.name
    repo = Path(__file__).resolve().parents[2]
    expected = {
        "HOME": runner / "home",
        "TMPDIR": derived / "tmp",
        "DERIVED_DATA": derived,
        "SIM_SET": ROOT / "sims",
        "BUN_INSTALL_CACHE_DIR": ROOT / "cache/studio-ci/bun",
        "GITHUB_WORKSPACE": repo,
        "RUNNER_TEMP": work / "_temp",
    }
    if work not in repo.parents or Path(step).resolve(strict=True).parent != work / "_temp":
        raise SystemExit("This step requires the listener's checkout and temporary job script.")
    for key, path in expected.items():
        if Path(os.environ[key]).resolve(strict=True) != path:
            raise SystemExit(f"This step requires the listener's {key}.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("This step requires one Actions job script.")
    runner, listener = listener_for(os.getpid())
    require_profile(listener, runner)
    require_profile(os.getpid(), runner)
    require_paths(runner, sys.argv[1])
