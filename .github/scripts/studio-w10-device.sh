#!/bin/bash
set -euo pipefail
case "$1" in ios|android) ;; *) exit 2 ;; esac
port=${DETOX_METRO_PORT:-9034}
if lsof -nP -iTCP:"$port" -sTCP:LISTEN; then
  echo "W10 needs port $port to start Metro from this checkout." >&2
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
