#!/bin/bash
set -euo pipefail

cli=${W12_MAESTRO_CLI:?}
if [[ ${1:-} == check-syntax ]]; then
  exec "$cli" "$@"
fi
if [[ ${W12_LANE:?} == ios ]]; then
  if [[ ${3:-} == hierarchy ]]; then
    # A fresh driver would cover the app whose focused tree is being inspected.
    [[ $# == 4 && $1 == --device && $2 == "${STUDIO_W12_HIERARCHY_DEVICE:?Run hierarchy within the W12 Detox session}" && $4 == --no-ansi ]]
    pid=${STUDIO_W12_HIERARCHY_PID:?}
    [[ $pid =~ ^[0-9]+$ ]]
    lsof -nP -a -p "$pid" -iTCP:22087 -sTCP:LISTEN >/dev/null
    exec "$cli" "$@"
  fi
  exec /bin/bash "$(dirname "$0")/studio-ios-maestro.sh" w12 "$@"
fi
cli="$(dirname "$0")/studio-android-maestro.sh"

# Maestro 2.4.0 uses host port 7001 for every single-device test session.
# Each listener has private temporary storage and shares the CI cache.
/bin/bash "$(dirname "$0")/studio-maestro-reap.sh"
exec /usr/bin/lockf -k "${A107:?}/cache/studio-ci/maestro-7001.lock" "$cli" "$@"
