"""Build the offline declaration reference from a registry. Pass a JSON array of package names.

An existing lock reproduces exact versions from the registry it records. Pass
--latest to deliberately re-pin the stable channel after a release, and
--registry=<url> to read a registry other than npm. GitHub Packages needs a
token in NODE_AUTH_TOKEN. Normal gate runs never access the registry.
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
from urllib.request import Request, urlopen
from urllib.parse import quote

DEST = Path("devtools/cli/tests/package-migration/release")
LOCK = DEST / "releases.json"
ARCHIVE = DEST / "release-declarations.tar.gz"
NPM = "https://registry.npmjs.org/"
REGISTRIES = (NPM, "https://npm.pkg.github.com/")


def fetch(registry, url):
    if not url.startswith(registry):
        raise ValueError(f"Expected a {registry} URL: {url}")
    headers = {"Accept": "application/json"}
    if registry != NPM:
        headers["Authorization"] = "Bearer " + os.environ["NODE_AUTH_TOKEN"]
    with urlopen(Request(url, headers=headers), timeout=90) as response:
        return response.read()


def collect(registry, name, pinned):
    if not re.fullmatch(r"(?:@[a-z0-9-]+/)?[a-z0-9._-]+", name):
        raise ValueError(f"Invalid package name: {name}")
    document = json.loads(fetch(registry, f"{registry}{quote(name, safe='@')}"))
    version = pinned["version"] if pinned else document["dist-tags"]["latest"]
    meta = document["versions"][version]
    raw = fetch(registry, meta["dist"]["tarball"])
    integrity = "sha512-" + base64.b64encode(hashlib.sha512(raw).digest()).decode()
    sha = hashlib.sha256(raw).hexdigest()
    if integrity != meta["dist"]["integrity"] or (pinned and sha != pinned["sha256"]):
        raise ValueError(f"{name}@{version}: registry tarball digest mismatch")
    files = {}
    members = {}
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
            elif re.search(r"\.(?:tsx?|[cm]ts)$", rel):
                members[rel] = archive.extractfile(member).read()
    # Declarations may import package sources by relative path. Keep those too,
    # or the reference resolves their types to any.
    pending = [path for path in files if re.search(r"\.(?:tsx?|[cm]ts)$", path)]
    prefix = f"node_modules/{name}/"
    while pending:
        path = pending.pop()
        base = PurePosixPath(path[len(prefix):]).parent
        for spec in re.findall(r"""(?:from|import\()\s*['"](\.{1,2}/[^'"]+)['"]""", files[path].decode("utf8", "replace")):
            target = os.path.normpath(str(base / spec))
            stem = re.sub(r"\.(?:[cm]?js|jsx)$", "", target)
            for candidate in [target] + [stem + ext for ext in (".ts", ".tsx", ".d.ts", ".mts", ".cts", "/index.ts", "/index.tsx", "/index.d.ts")]:
                if candidate in members and prefix + candidate not in files:
                    files[prefix + candidate] = members[candidate]
                    pending.append(prefix + candidate)
                    break
    return name, {"version": meta["version"], "sha256": sha}, files


def main():
    flags = [arg for arg in sys.argv[1:] if arg.startswith("--")]
    names_file = next((arg for arg in sys.argv[1:] if not arg.startswith("--")), None)
    pinned = json.loads(LOCK.read_text()) if LOCK.exists() else {}
    registry = next((arg.split("=", 1)[1] for arg in flags if arg.startswith("--registry=")), pinned.get("registry", NPM))
    registry = registry.rstrip("/") + "/"
    if registry not in REGISTRIES or any(arg != "--latest" and not arg.startswith("--registry=") for arg in flags):
        raise ValueError(f"Usage: [--latest] [--registry={'|'.join(REGISTRIES)}] [names.json]")
    names = sorted(json.loads(Path(names_file).read_text()) if names_file else pinned["packages"])
    prior = {} if "--latest" in sys.argv or not LOCK.exists() else json.loads(LOCK.read_text())["packages"]
    if prior and set(prior) != set(names):
        raise ValueError("Release package set changed. Review and use --latest to re-pin.")
    with tempfile.TemporaryDirectory(dir=DEST) as temp, concurrent.futures.ThreadPoolExecutor(6) as pool:
        packed = Path(temp) / ARCHIVE.name
        lock = {}
        with packed.open("wb") as output, gzip.GzipFile(filename="", fileobj=output, mode="wb", mtime=0) as zipped, tarfile.open(fileobj=zipped, mode="w|") as bundle:
            for name, pin, files in pool.map(lambda n: collect(registry, n, prior.get(n)), names):
                lock[name] = pin
                for path, data in sorted(files.items()):
                    info = tarfile.TarInfo(path)
                    info.size = len(data)
                    bundle.addfile(info, io.BytesIO(data))
        digest = hashlib.sha256(packed.read_bytes()).hexdigest()
        if prior and digest != json.loads(LOCK.read_text())["declarationsSha256"]:
            raise ValueError("Reconstructed declarations differ from the pinned archive")
        new_lock = Path(temp) / LOCK.name
        record = {"declarationsSha256": digest, "packages": lock}
        if registry != NPM:
            record["registry"] = registry
        new_lock.write_text(json.dumps(record, indent=2) + "\n")
        os.replace(packed, ARCHIVE)
        os.replace(new_lock, LOCK)


if __name__ == "__main__":
    main()
