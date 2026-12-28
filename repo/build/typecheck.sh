#!/bin/bash
bun run prepare:core || exit $?
exec tsc -b --preserveWatchOutput tsconfig.build.json "$@"
