#!/bin/bash
set -e
tsc -b --preserveWatchOutput tsconfig.build.json "$@"

# Project references emit directly into each package's published types directory.
# Finish those declarations with the same module paths and maps as a normal build.
if [[ $# -eq 0 ]]; then
  bun run build:types --filter='./packages/**' --cache=local:r
fi
