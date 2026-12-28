#!/bin/bash
bun run prepare:sources || exit $?
exec tsc -b --preserveWatchOutput tsconfig.build.json "$@"
