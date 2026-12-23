import base64
import hashlib
import json
import os
import subprocess
import sys
import tempfile


def stage(name, directory, data=None):
    command = ["node", "--import=tsx", sys.argv[1], name, directory]
    payload = json.dumps(data).encode() if data is not None else None
    return json.loads(subprocess.check_output(command, input=payload))


def tar_output(command, archive, directory):
    # Regular file descriptors let subprocess use a blocking waitpid on emulated Linux.
    archive.seek(0)
    with tempfile.TemporaryFile(dir=directory) as output:
        subprocess.run(command, stdin=archive, stdout=output, check=True)
        output.seek(0)
        return output.read().decode()


def measure(target, plan, directory):
    if "pack" in target:
        subprocess.run(
            target["pack"], cwd=target["cwd"], stdout=subprocess.DEVNULL, check=True
        )
    digest = hashlib.sha512()
    with open(target["archive"], "rb") as source, tempfile.TemporaryFile(dir=directory) as snapshot:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
            snapshot.write(block)
        result = {
            "digest": "sha512-" + base64.b64encode(digest.digest()).decode(),
            "members": tar_output(plan["members"], snapshot, directory),
        }
        if "pack" in target:
            result["manifest"] = tar_output(plan["manifest"], snapshot, directory)
        return result


def verify():
    with tempfile.TemporaryDirectory(prefix="security-supply-chain-archives-") as directory:
        plan = stage("plan", directory)
        archives = {}
        for target in plan["archives"]:
            archives[target["archive"]] = measure(target, plan, directory)
        evidence = stage("seal", directory, {"source": plan["source"], "archives": archives})
        subprocess.run(
            ["bun", "run", "gates:security-supply-chain:verify"], env={**os.environ, **evidence}, check=True
        )


if __name__ == "__main__":
    verify()
