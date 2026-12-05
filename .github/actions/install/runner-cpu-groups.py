import fcntl
import os
from pathlib import Path
import re
import shlex
import time


def reserve_group(allowed, number, directory):
    groups = [allowed[i : i + 4] for i in range(0, len(allowed) - 3, 4)]
    first = (number - 1) % len(groups)
    while True:
        for i in range(len(groups)):
            group = groups[(first + i) % len(groups)]
            lock = (directory / ("cpus-" + "-".join(map(str, group)))).open("a")
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                return group, lock
            except BlockingIOError:
                lock.close()
        time.sleep(0.5)


def process(pid):
    # Fields after the closing comm delimiter start with state, ppid (3, 4).
    try:
        name, fields = (Path("/proc") / str(pid) / "stat").read_text().rsplit(")", 1)
    except FileNotFoundError:
        return "", []
    return name.split("(", 1)[1], fields.split()


def reserve():
    number = re.fullmatch(r"a107-linux-(\d+)", os.environ.get("RUNNER_NAME", ""))
    marker = Path("/sys/devices/system/cpu/cpu0/regs/identification/midr_el1")
    if not number or not marker.exists() or os.environ.get("CI_RUNNER_CPU_GROUP"):
        return
    allowed = sorted(os.sched_getaffinity(0))
    if len(allowed) <= 4:
        return
    pid = os.getppid()
    while pid > 1:
        name, fields = process(pid)
        if name == "Runner.Worker":
            break
        pid = int(fields[1]) if fields else 0
    else:
        raise RuntimeError("Cannot find the job worker for the CPU reservation")

    directory = Path.home() / ".cache/ms-playwright/.job-cpu-groups"
    directory.mkdir(exist_ok=True, parents=True)
    group, lock = reserve_group(allowed, int(number[1]), directory)
    if os.fork() == 0:
        # Keep the lease across job steps without holding an action output pipe.
        for fd in (0, 1, 2):
            os.close(fd)
        start = fields[19]  # Field 22 distinguishes the worker from a reused PID.
        try:
            while True:
                _, current = process(pid)
                if not current or current[0] in ("Z", "X") or current[19] != start:
                    break
                time.sleep(1)
        finally:
            os._exit(0)
    lock.close()
    mask = ",".join(map(str, group))
    print("Job CPUs", mask, flush=True)
    startup = Path(os.environ["RUNNER_TEMP"]) / "job-cpu-group.bash"
    previous = os.environ.get("BASH_ENV")
    startup.write_text(
        ("source " + shlex.quote(previous) + "\n" if previous else "")
        + 'taskset -pc ' + mask + ' "$$" >/dev/null\n'
    )
    with open(os.environ["GITHUB_ENV"], "a") as env:
        env.write(f"CI_RUNNER_CPU_GROUP={mask}\nBASH_ENV={startup}\n")


if __name__ == "__main__":
    reserve()
