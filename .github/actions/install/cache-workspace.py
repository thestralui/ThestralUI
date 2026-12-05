"""Reuse successful full JS builds across jobs on the Studio's shared volume."""

import fcntl
import hashlib
import os
from pathlib import Path
import platform
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import zipfile
import zlib


def output(*args):
    return subprocess.check_output(args).strip()


def generated():
    # Include ignored build outputs such as dist-zero and .thestralui. Bun owns
    # node_modules, which the install step recreates before every build.
    paths = subprocess.check_output(
        ["git", "ls-files", "--others", "-z", "--exclude=node_modules/"]
    )
    return [Path(os.fsdecode(path)) for path in paths.split(b"\0") if path]


def changed():
    return subprocess.run(["git", "diff", "--quiet", "HEAD", "--"]).returncode != 0


def run_build():
    result = subprocess.run(sys.argv[1:]).returncode
    if result:
        sys.exit(result if result > 0 else 128 - result)


def key():
    source = [
        output("git", "rev-parse", "HEAD^{tree}"),
        hashlib.sha256(Path("bun.lock").read_bytes()).digest(),
        output("bun", "--revision"),
        output("node", "--version"),
        str(Path.cwd()).encode(),
        platform.platform().encode(),
        os.environ.get("GITHUB_REPOSITORY", "").encode(),
        os.environ["GITHUB_REF"].encode(),
    ]
    for name, value in sorted(os.environ.items()):
        if name in {"CI", "NODE_ENV", "NODE_OPTIONS", "LANG", "TZ"} or name.startswith(
            ("THESTRALUI_", "EXPO_PUBLIC_", "VITE_", "SKIP_", "NEXT_PUBLIC_")
        ):
            source.append(os.fsencode(name + "=" + value))
    return hashlib.sha256(b"\0".join(source)).hexdigest()


def restore(archive):
    root = Path.cwd()
    with zipfile.ZipFile(archive) as cached, tempfile.TemporaryDirectory(
        dir=os.environ["RUNNER_TEMP"]
    ) as stage:
        for entry in cached.infolist():
            path = Path(entry.filename)
            if (
                path.is_absolute() or ".." in path.parts
                or ".git" in path.parts or "node_modules" in path.parts
                or not stat.S_ISREG(entry.external_attr >> 16)
                or (root / path).exists() or (root / path).resolve() != root / path
            ):
                raise ValueError("Invalid build output " + entry.filename)
            restored = Path(stage, path)
            restored.parent.mkdir(parents=True, exist_ok=True)
            with cached.open(entry) as src, restored.open("xb") as dest:
                shutil.copyfileobj(src, dest)
            restored.chmod(entry.external_attr >> 16 & 0o777)
        # Complete CRC and path checks before placing any output in the checkout.
        for entry in cached.infolist():
            dest = root / entry.filename
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(Path(stage, entry.filename), dest)


def save(archive, paths):
    partial = archive.with_suffix(".partial")
    try:
        with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED, compresslevel=1) as cache:
            for path in paths:
                if not stat.S_ISREG(path.lstat().st_mode):
                    raise ValueError("Unsupported build output " + str(path))
                cache.write(path)
        partial.replace(archive)
    finally:
        partial.unlink(missing_ok=True)


def main():
    turbo = Path(os.environ.get("TURBO_CACHE_DIR") or Path.home() / ".cache/turbo")
    directory = turbo / "workspace-js"
    if changed() or generated() or Path.cwd() in directory.resolve().parents:
        run_build()
        return
    digest = key()
    directory.mkdir(parents=True, exist_ok=True)
    archive = directory / (digest + ".zip")
    # A finite set of advisory locks also recovers from a cancelled builder.
    with (directory / (digest[:2] + ".lock")).open("ab") as lock:
        while True:
            # All waiting jobs can restore in parallel as soon as the writer finishes.
            fcntl.flock(lock, fcntl.LOCK_SH)
            rejected = None
            if archive.is_file():
                rejected = archive.stat().st_ino
                try:
                    restore(archive)
                except (ValueError, zipfile.BadZipFile, zlib.error, EOFError) as error:
                    print("Discarding incomplete build cache:", error, flush=True)
                else:
                    print("Restored workspace build", digest, flush=True)
                    return
            fcntl.flock(lock, fcntl.LOCK_UN)
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                time.sleep(0.2)
                continue
            if not archive.exists() or archive.stat().st_ino == rejected:
                archive.unlink(missing_ok=True)
                break

        run_build()
        if changed():
            return
        try:
            save(archive, generated())
            # Protect active restores while pruning older archives and incomplete writes.
            with (directory / "prune.lock").open("ab") as pruning:
                fcntl.flock(pruning, fcntl.LOCK_EX)
                entries = sorted(directory.glob("*.zip"), key=os.path.getmtime, reverse=True)
                for stale in entries[4:] + list(directory.glob("*.partial")):
                    with (directory / (stale.stem[:2] + ".lock")).open("ab") as other:
                        try:
                            fcntl.flock(other, fcntl.LOCK_EX | fcntl.LOCK_NB)
                        except BlockingIOError:
                            continue
                        stale.unlink(missing_ok=True)
            print("Saved workspace build", digest, flush=True)
        except (ValueError, OSError, zipfile.LargeZipFile) as error:
            print("Could not save workspace build:", error, flush=True)


if __name__ == "__main__":
    main()
