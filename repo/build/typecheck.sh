#!/bin/bash
set -e

# The root check and the type performance test can run concurrently. Both emit
# to the published types directories, so keep compilation and finalization
# together under one checkout-local lock.
if [[ $# -eq 0 || "$*" == --extendedDiagnostics ]]; then
  mkdir -p node_modules/.cache
  lock=node_modules/.cache/thestralui-typecheck.lock
  if command -v flock >/dev/null; then
    exec flock "$lock" "$0" --locked "$@"
  fi
  exec lockf -k "$lock" "$0" --locked "$@"
fi

if [[ "$1" == --locked ]]; then
  shift
  tsc -b --preserveWatchOutput tsconfig.build.json "$@"
  exec bun run build:types --filter='./packages/**' --cache=local:r
fi

exec tsc -b --preserveWatchOutput tsconfig.build.json "$@"
