"""Serve fresh, fixed-format Studio inventory to one local process tree or the native-timing-budgets job."""

import argparse
import ctypes
import fcntl
import hashlib
import json
from http.client import HTTPException
import os
from pathlib import Path
import re
import signal
import socket
import struct
import subprocess
import sys
import time
from urllib.request import Request, urlopen

ROOT = Path("/Users/AI-Test/bs-test/a107")
INSTALL = ROOT / "ops/studio-tools/native-timing-budgets"
RUNNER = ROOT / "actions-runner/bin"
WORK = ROOT / "actions-runner/_work"
BUN = ROOT / "tools/bun/bin/bun"
MEASURE = WORK / "ThestralUI/ThestralUI/tests/perf/native-timing/measure.ts"
GITHUB = "https://api.github.com/repos/thestralui/ThestralUI/actions/runs"
MAX_BYTES = 8 * 1024 * 1024
LIB = ctypes.CDLL("/usr/lib/libproc.dylib")
LIB.proc_pidinfo.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_uint64, ctypes.c_void_p, ctypes.c_int]
LIB.proc_pidpath.argtypes = [ctypes.c_int, ctypes.c_void_p, ctypes.c_uint32]


def process(pid):
    # PROC_PIDTBSDINFO supplies kernel parentage and the process birth time.
    buf = ctypes.create_string_buffer(256)
    size = LIB.proc_pidinfo(pid, 3, 0, buf, len(buf))
    if size < 136:
        raise ValueError("process identity unavailable")
    actual, parent = struct.unpack_from("=II", buf, 12)
    if actual != pid:
        raise ValueError("process identity changed")
    return parent, struct.unpack_from("=QQ", buf, size - 16)


def executable(pid):
    path = ctypes.create_string_buffer(4096)
    if LIB.proc_pidpath(pid, path, len(path)) <= 0:
        raise ValueError("executable identity unavailable")
    return Path(os.fsdecode(path.value))


def github(url):
    request = Request(url, headers={"User-Agent": "Studio-native-timing-budgets", "Cache-Control": "no-cache"})
    with urlopen(request, timeout=8) as response:
        return json.loads(response.read(1024 * 1024))


def active_job(run, attempt):
    if run == "0" or attempt == "0":
        return False
    url = f"{GITHUB}/{run}/attempts/{attempt}"
    details = github(url)
    if (details["id"] != int(run) or details["status"] != "in_progress"
            or details["run_attempt"] != int(attempt) or details.get("head_branch") != "main"
            or details.get("head_repository", {}).get("full_name", "").lower() != "thestralui/thestralui"):
        return False
    if (details["path"] == ".github/workflows/native-timing-budgets.yml"
            and details["event"] in ("schedule", "workflow_dispatch")):
        names = ("measurement (low-end)", "measurement (browser)")
    elif (details["path"] == ".github/workflows/gate-suite.yml"
          and details["event"] == "workflow_dispatch"
          and any(
              ref["path"].partition("@")[0] == "thestralui/ThestralUI/.github/workflows/native-timing-budgets.yml"
              and ref["sha"] == details["head_sha"]
              for ref in details.get("referenced_workflows", [])
          )):
        names = ("native-timing / measurement (low-end)",)
    else:
        return False
    for job in github(url + "/jobs?per_page=100")["jobs"]:
        if (job["run_id"] == int(run) and job["status"] == "in_progress" and job["runner_id"] == 21
                and job["runner_name"] == "a107-studio" and "native-timing-budgets" in job["labels"]
                and job["name"] in names
                and [step["name"] for step in job["steps"] if step["status"] == "in_progress"] == ["Measure"]):
            return "low-end" if job["name"].endswith("(low-end)") else "browser"
    return False


def native(args):
    return subprocess.check_output(["/bin/ps", *args], env={"LC_ALL": "en_US.UTF-8"},
                                   stderr=subprocess.DEVNULL, timeout=3)


def measurement_profile(pid, run, attempt):
    if os.getpgid(pid) != pid or executable(pid) != BUN:
        return None
    for line in native(["-p", str(pid), "-o", "pid=,ppid=,command="]).splitlines():
        fields = line.split(None, 2)
        if len(fields) != 3 or fields[0] != str(pid).encode():
            continue
        for profile in ("low-end", "browser"):
            evidence = WORK / "_temp" / f"native-timing-budgets-{profile}-{run}-{attempt}"
            command = os.fsencode(f"{BUN} {MEASURE} {profile} {evidence}")
            if fields[2] == command or (profile == "low-end" and fields[2] == command + b" --recalibrate"):
                return profile
    return None


def measurement_result(query, target, peer):
    leader = os.getpgid(peer)
    if leader <= 1 or leader != process(peer)[0]:
        raise ValueError("measurement leader required")
    if query == "group":
        if target != leader:
            raise ValueError("unexpected group")
        return str(leader).encode("ascii")
    if query == "contenders":
        if target:
            if not re.fullmatch(r"emulator|qemu-system-[\w-]+", executable(target).name):
                raise ValueError("unknown emulator")
            child = target
            while child > 1 and child != leader:
                child = process(child)[0]
            if child != leader:
                raise ValueError("unrelated emulator")
        field = "pid=,ppid=,command="
    elif query == "leftovers" and target == leader:
        field = "pid=,pgid=,comm="
    else:
        raise ValueError("unexpected measurement request")
    rows = native(["-axo", field])
    if not 0 < len(rows) <= MAX_BYTES:
        raise ValueError("invalid process sample")
    # Run the installed classifier, with fixed code and working directory.
    # Its only output is a JSON array of positive integer process IDs.
    output = subprocess.check_output(
        [str(BUN), str(INSTALL / "process-state.ts"), query, str(target)],
        cwd=INSTALL, env={"PATH": "/usr/bin:/bin", "LC_ALL": "en_US.UTF-8",
                          "HOME": str(INSTALL), "CFFIXED_USER_HOME": str(INSTALL),
                          "TMPDIR": str(INSTALL / "tmp"),
                          "BUN_RUNTIME_TRANSPILER_CACHE_PATH": "0"},
        input=rows, stderr=subprocess.DEVNULL, timeout=3)
    ids = json.loads(output)
    if not isinstance(ids, list) or not all(type(pid) is int and pid > 0 for pid in ids):
        raise ValueError("invalid process IDs")
    if query == "leftovers":
        ids = [pid for pid in ids if pid != peer]
    return json.dumps(ids).encode("ascii")


def respond(connection, permitted):
    connection.settimeout(2)
    peer = connection.getsockopt(0, 2)
    with connection.makefile("rb") as request:
        data = request.read(100)
    match = re.fullmatch(rb"(contenders|leftovers|group) (\d{1,10}) (\d{1,19}) (\d{1,19})\n", data)
    if not match:
        return
    query, pid, run, attempt = (part.decode("ascii") for part in match.groups())
    if not permitted(peer, query, int(pid), run, attempt):
        return
    result = measurement_result(query, int(pid), peer)
    connection.sendall(struct.pack("!I", len(result)) + result)


def authorization(owner, owner_birth, managed):
    verified = None

    def permitted(peer, query, target, run, attempt):
        nonlocal verified
        child = peer
        worker = None
        ancestry = set()
        while child > 1:
            parent, birth = process(child)
            ancestry.add((child, birth))
            if managed and executable(child) == RUNNER / "Runner.Worker":
                if executable(parent) != RUNNER / "Runner.Listener":
                    return False
                worker = (child, birth)
            if (child, birth) == (owner, owner_birth):
                if not managed:
                    return True
                if worker is None or executable(peer) != INSTALL / "timing-state":
                    return False
                if verified and verified[0] == worker:
                    # The leader disappears from native ancestry on exit, including for orphans.
                    return verified[1:3] == (run, attempt) and verified[3] in ancestry
                if query != "group" or target != process(peer)[0]:
                    return False
                leader = (target, process(target)[1])
                profile = measurement_profile(target, run, attempt)
                if not profile:
                    return False
                # The worker can start the step before its status reaches the Actions API.
                for poll in range(3):
                    if active_job(run, attempt) == profile:
                        break
                    if poll < 2:
                        time.sleep(2)
                else:
                    return False
                if process(target)[1] != leader[1] or process(peer)[0] != target:
                    return False
                verified = (worker, run, attempt, leader)
                return True
            child = parent
        return False

    return permitted


def serve(owner, managed):
    owner_birth = process(owner)[1]
    permitted = authorization(owner, owner_birth, managed)
    address = INSTALL / ("inventory.sock" if managed else f"local-{owner}.sock")

    def owner_alive():
        try:
            return process(owner)[1] == owner_birth
        except ValueError:
            return False

    os.umask(0o077)
    (INSTALL / "tmp").mkdir(exist_ok=True, mode=0o700)
    deployed = [INSTALL / name for name in ("serve.py", "process-state.ts", "timing-state")]
    def installation_digest():
        return tuple(hashlib.sha256(path.read_bytes()).digest() for path in deployed)
    started_with = installation_digest()
    # A stopped listener may leave its socket behind. Only one reader may replace it.
    with address.with_suffix(".lock").open("a") as lock, socket.socket(socket.AF_UNIX) as listener:
        while owner_alive():
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if not managed:
                    raise
                # A replacement launcher may arrive before the previous one exits.
                time.sleep(0.25)
        else:
            return
        address.unlink(missing_ok=True)
        listener.bind(str(address))
        try:
            listener.listen(8)
            listener.settimeout(1)
            while owner_alive():
                try:
                    connection, _ = listener.accept()
                except socket.timeout:
                    continue
                with connection:
                    try:
                        if started_with == installation_digest():
                            respond(connection, permitted)
                    except (OSError, ValueError, KeyError, TypeError, HTTPException, subprocess.SubprocessError):
                        # No success frame is sent after an authorization or inventory failure.
                        continue
        finally:
            address.unlink(missing_ok=True)
            if not managed:
                address.with_suffix(".lock").unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--local-parent", type=int)
    mode.add_argument("--runner-parent", type=int)
    args = parser.parse_args()
    owner = args.local_parent if args.local_parent is not None else args.runner_parent
    if owner <= 1:
        parser.error("expected a live local process")
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    serve(owner, args.runner_parent is not None)
