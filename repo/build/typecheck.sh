#!/bin/bash
exec tsc -b --preserveWatchOutput tsconfig.build.json "$@"
