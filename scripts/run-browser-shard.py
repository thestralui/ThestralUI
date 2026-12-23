import os
from pathlib import Path
import re
import sys


# The Studio's x64 Linux runners share an Arm VM. Give the browser and its
# children a consistent four-core group so their thread pools fit the host.
if (
    os.environ.get("RUNNER_ENVIRONMENT") == "self-hosted"
    and os.environ.get("RUNNER_ARCH") == "X64"
    and Path("/sys/devices/system/cpu/cpu0/regs/identification/midr_el1").exists()
):
    runner = re.search(r"-(\d+)$", os.environ.get("RUNNER_NAME", ""))
    allowed = sorted(os.sched_getaffinity(0))
    if runner and len(allowed) > 4:
        start = (int(runner[1]) - 1) * 4
        cores = [allowed[(start + offset) % len(allowed)] for offset in range(4)]
        os.sched_setaffinity(0, cores)
        print("Browser shard CPUs", *cores, flush=True)

if os.environ.pop("TEST_INTEGRITY_SHARE_TEST_APP", None) == "1":
    server = Path(__file__).resolve().parents[1] / "code/test-app/with-web-server.cjs"
    os.execvp("node", ["node", str(server), *sys.argv[1:]])

os.execvp(sys.argv[1], sys.argv[1:])
