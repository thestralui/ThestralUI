#!/bin/bash
# Run the reviewed copy on the Studio, never an entry point supplied by a PR.
# Arguments are an operator-staged worker directory, run ID, head, tree and base.
set -euo pipefail
umask 077
[[ $# == 5 && -n ${A107:-} && -z ${A107_SLOT_HELD:-} ]] || exit 64
cd "$HOME/Documents/ci_engine-work/cutover"
[[ $1 =~ ^[a-z0-9-]+$ && ! -L $1 && -f $1/rollout.py ]] || exit 64
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_ALLOW_PROTOCOL=file
export CARGO_BUILD_JOBS=2 RUST_TEST_THREADS=2
exec python3 -IBu "$1/rollout.py" "${@:2}"
