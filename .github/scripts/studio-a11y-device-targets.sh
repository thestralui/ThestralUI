#!/bin/bash
set -euo pipefail
case "$1" in ios|android) ;; *) exit 2 ;; esac
# The iOS device run starts Metro on 9034, the port the Maestro and Expo Go lanes also use on this
# Mac. Share their lock so the two macOS runners never start Metro on it at the same time.
if [[ $1 == ios && -z ${A11Y_DEVICE_TARGETS_METRO_LOCKED:-} && -n ${A107:-} ]]; then
  /bin/bash "$(dirname "$0")/studio-maestro-reap.sh"
  A11Y_DEVICE_TARGETS_METRO_LOCKED=1 exec /usr/bin/lockf -k "$A107/cache/studio-ci/maestro-7001.lock" /bin/bash "$0" "$@"
fi
port=${DETOX_METRO_PORT:-9034}
if lsof -nP -iTCP:"$port" -sTCP:LISTEN; then
  echo "a11y-device-targets needs port $port to start Metro from this checkout." >&2
  exit 1
fi
if [[ $1 == ios ]]; then
  exec bun run gates:touch-target-device-ios
fi

# ADB requires a numeric port. Ask the OS for one, then verify the daemon owns it.
adb_port=$(node -e '
  const server = require("node:net").createServer()
  server.listen(0, "127.0.0.1", () => {
    console.log(server.address().port)
    server.close()
  })
')
exec bash "$(dirname "$0")/studio-adb.sh" "$adb_port" "$DETOX_AVD_NAME" bun run gates:touch-target-device-android
