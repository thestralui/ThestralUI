"""Build the offline declaration reference from npm. Pass a JSON array of package names.

An existing lock reproduces exact versions. Pass --latest to deliberately re-pin
the stable channel after a release. Normal gate runs never access the registry.
"""

import base64
import concurrent.futures
import gzip
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tarfile
import tempfile
from urllib.request import urlopen
from urllib.parse import quote

DEST = Path("gates/api")
LOCK = DEST / "releases.json"
ARCHIVE = DEST / "release-declarations.tar.gz"


def fetch(url):
    if not url.startswith("https://registry.npmjs.org/"):
        raise ValueError(f"Expected an npm registry URL: {url}")
    with urlopen(url, timeout=90) as response:
        return response.read()


def collect(name, pinned):
    if not re.fullmatch(r"(?:@[a-z0-9-]+/)?[a-z0-9._-]+", name):
        raise ValueError(f"Invalid package name: {name}")
    version = pinned["version"] if pinned else "latest"
    meta = json.loads(fetch(f"https://registry.npmjs.org/{quote(name, safe='')}/{version}"))
    raw = fetch(meta["dist"]["tarball"])
    integrity = "sha512-" + base64.b64encode(hashlib.sha512(raw).digest()).decode()
    sha = hashlib.sha256(raw).hexdigest()
    if integrity != meta["dist"]["integrity"] or (pinned and sha != pinned["sha256"]):
        raise ValueError(f"{name}@{version}: registry tarball digest mismatch")
    files = {}
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as archive:
        manifest = json.load(archive.extractfile("package/package.json"))
        if (manifest["name"], manifest["version"]) != (name, meta["version"]):
            raise ValueError(f"{name}: tarball manifest does not match registry")
        exported = json.dumps([manifest.get("types"), manifest.get("exports")])
        source_types = re.search(r'"[^"]*(?<!\.d)\.(?:tsx?|[cm]ts)"', exported)
        for member in archive:
            path = PurePosixPath(member.name)
            if not member.isfile() or path.parts[0] != "package" or ".." in path.parts:
                continue
            rel = str(path.relative_to("package"))
            if (rel == "package.json" or re.search(r"\.d\.[cm]?ts$", rel)
                or rel.lower().startswith(("license", "licence", "copying"))
                or rel.endswith(".css") or (rel.endswith(".json") and "./" + rel in exported)
                or (source_types and re.search(r"\.(?:tsx?|[cm]ts)$", rel))):
                files[f"node_modules/{name}/{rel}"] = archive.extractfile(member).read()
    return name, {"version": meta["version"], "sha256": sha}, files


def main():
    names_file = next((arg for arg in sys.argv[1:] if arg != "--latest"), None)
    names = sorted(json.loads(Path(names_file).read_text()) if names_file else json.loads(LOCK.read_text())["packages"])
    prior = {} if "--latest" in sys.argv or not LOCK.exists() else json.loads(LOCK.read_text())["packages"]
    if prior and set(prior) != set(names):
        raise ValueError("Release package set changed. Review and use --latest to re-pin.")
    with tempfile.TemporaryDirectory(dir=DEST) as temp, concurrent.futures.ThreadPoolExecutor(6) as pool:
        packed = Path(temp) / ARCHIVE.name
        lock = {}
        with packed.open("wb") as output, gzip.GzipFile(filename="", fileobj=output, mode="wb", mtime=0) as zipped, tarfile.open(fileobj=zipped, mode="w|") as bundle:
            for name, pin, files in pool.map(lambda n: collect(n, prior.get(n)), names):
                lock[name] = pin
                for path, data in sorted(files.items()):
                    info = tarfile.TarInfo(path)
                    info.size = len(data)
                    bundle.addfile(info, io.BytesIO(data))
        digest = hashlib.sha256(packed.read_bytes()).hexdigest()
        if prior and digest != json.loads(LOCK.read_text())["declarationsSha256"]:
            raise ValueError("Reconstructed declarations differ from the pinned archive")
        new_lock = Path(temp) / LOCK.name
        new_lock.write_text(json.dumps({"declarationsSha256": digest, "packages": lock}, indent=2) + "\n")
        os.replace(packed, ARCHIVE)
        os.replace(new_lock, LOCK)


if __name__ == "__main__":
    main()
