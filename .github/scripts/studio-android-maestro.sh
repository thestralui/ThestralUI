#!/bin/bash
set -euo pipefail

console=${STUDIO_ANDROID_CONSOLE_PORT:?}
[[ $console =~ ^[0-9]{4}$ ]]
console=$((10#$console))
((console >= 5554 && console <= 5682 && console % 2 == 0))
serial="emulator-$console"
[[ $1 == --device && $2 == "$serial" && $3 == test ]]
shift 2
key=${STUDIO_W12_ADB_KEY:?}
[[ $key == "$RUNNER_TEMP"/w12-adb-*/.android/adbkey && -s $key && -s $key.pub ]]
expected=${HOME##*/}
[[ $expected == "thestralui-${W12_LANE:?}-"* ]]
sdk_adb="${ANDROID_HOME:?}/platform-tools/adb"
actual=$("$sdk_adb" -P "${ANDROID_ADB_SERVER_PORT:?}" -s "$serial" emu avd name | tr -d '\r')
[[ ${actual%%$'\n'*} == "$expected" ]]
endpoint=$((console + 1))
owner=$(lsof -nP -i4TCP@127.0.0.1:"$console" -sTCP:LISTEN -t)
[[ $owner =~ ^[0-9]+$ ]]
lsof -nP -a -p "$owner" -i4TCP@127.0.0.1:"$endpoint" -sTCP:LISTEN >/dev/null

# Give Dadb exclusive access to the guest until the direct session closes.
server=${STUDIO_W12_ADB_PID:?}
[[ $server =~ ^[0-9]+$ ]]
owns_server() {
  lsof -nP -a -p "$server" -i4TCP@127.0.0.1:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN >/dev/null
}
resume_server() {
  if owns_server; then kill -CONT "$server" 2>/dev/null || true; fi
}
owns_server
trap resume_server EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
kill -STOP "$server"

# Direct device discovery names the verified guest by its TCP endpoint.
export MAESTRO_PLATFORM=android STUDIO_ANDROID_MAESTRO=1
export MAESTRO_OPTS="${MAESTRO_OPTS:+$MAESTRO_OPTS }-Duser.home=${key%/.android/adbkey}"
echo "Maestro on $serial ($expected) uses 127.0.0.1:$endpoint, owned by PID $owner"
"${W12_MAESTRO_CLI:?}" --host 127.0.0.1 --port "$endpoint" --device "127.0.0.1:$endpoint" "$@"
