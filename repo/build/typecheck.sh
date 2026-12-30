#!/bin/bash
set -e

# The root check and the type performance test share the project reference
# cache. Keep their compilers under one checkout-local lock.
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
  # Consumers resolve the published declarations. Build those first and keep
  # raw project reference output private so it cannot change workspace hashes.
  (
    exec bun run build:types --filter='./packages/**' --cache=local:r
  )
  # The performance test measures a complete check even with a warm cache.
  if [[ "$1" == --extendedDiagnostics ]]; then
    set -- --force "$@"
  fi
  tsc -b --preserveWatchOutput tsconfig.build.json "$@"
  exit
fi

exec tsc -b --preserveWatchOutput tsconfig.build.json "$@"
