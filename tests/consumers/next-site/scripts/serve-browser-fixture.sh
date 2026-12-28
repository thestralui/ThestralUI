#!/usr/bin/env bash
set -euo pipefail

# The test-integrity collector already supplies a disposable copy for this suite.
if [[ -n "${TEST_INTEGRITY_NEXT_FIXTURE_SOURCE:-}" ]]; then
  export NODE_ENV=development NEXT_TELEMETRY_DISABLED=1
  exec bun run dev:next --port "${PORT:-5005}"
fi

# Next writes mode-specific declarations into its project root when it starts.
fixture=$(mktemp -d "${TMPDIR:-/tmp}/thestralui-next-site.XXXXXX")
trap 'rm -rf "$fixture"' EXIT
trap 'exit 0' TERM INT
workspace=$(cd ../../.. && pwd)
tar --exclude=node_modules --exclude=.next --exclude=.thestralui --exclude=test-results \
  --exclude=thestralui.generated.css -cf - . | tar -xf - -C "$fixture"
ln -s "$workspace/node_modules" "$fixture/node_modules"
cd "$fixture"
NODE_ENV=development NEXT_TELEMETRY_DISABLED=1 bun run dev:next --port "${PORT:-5005}"
