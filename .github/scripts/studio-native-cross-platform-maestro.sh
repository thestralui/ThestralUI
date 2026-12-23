#!/bin/bash
set -euo pipefail

cli=${NATIVE_CROSS_PLATFORM_MAESTRO_CLI:?}
if [[ ${1:-} == check-syntax ]]; then
  exec "$cli" "$@"
fi
if [[ ${NATIVE_CROSS_PLATFORM_LANE:?} == ios ]]; then
  if [[ ${3:-} == hierarchy ]]; then
    # A fresh driver would cover the app whose focused tree is being inspected.
    [[ $# == 4 && $1 == --device && $2 == "${STUDIO_NATIVE_CROSS_PLATFORM_HIERARCHY_DEVICE:?Run hierarchy within the native-cross-platform Detox session}" && $4 == --no-ansi ]]
    pid=${STUDIO_NATIVE_CROSS_PLATFORM_HIERARCHY_PID:?}
    [[ $pid =~ ^[0-9]+$ ]]
    lsof -nP -a -p "$pid" -iTCP:22087 -sTCP:LISTEN >/dev/null
    exec "$cli" "$@"
  fi
  exec /bin/bash "$(dirname "$0")/studio-ios-maestro.sh" native-cross-platform "$@"
fi
cli="$(dirname "$0")/studio-android-maestro.sh"

# Maestro 2.4.0 uses host port 7001 for every single-device test session.
# Each listener has private temporary storage and shares the CI cache.
/bin/bash "$(dirname "$0")/studio-maestro-reap.sh"
exec /usr/bin/lockf -k "${A107:?}/cache/studio-ci/maestro-7001.lock" "$cli" "$@"
