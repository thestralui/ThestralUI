#!/bin/bash
set -euo pipefail

console=${STUDIO_ANDROID_CONSOLE_PORT:?}
[[ $console =~ ^[0-9]{4}$ ]]
console=$((10#$console))
((console >= 5700 && console <= 5798 && console % 2 == 0))
serial="emulator-$console"
[[ $1 == --device && $2 == "$serial" && $3 == test ]]
shift 2
key=${STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY:?}
[[ $key == "$RUNNER_TEMP"/native-cross-platform-adb-*/.android/adbkey && -s $key && -s $key.pub ]]
expected=${HOME##*/}
[[ $expected == "thestralui-${NATIVE_CROSS_PLATFORM_LANE:?}-"* ]]
sdk_adb="${ANDROID_HOME:?}/platform-tools/adb"
actual=$("$sdk_adb" -P "${ANDROID_ADB_SERVER_PORT:?}" -s "$serial" emu avd name | tr -d '\r')
[[ ${actual%%$'\n'*} == "$expected" ]]
endpoint=$((console + 1))
owner=$(lsof -nP -i4TCP@127.0.0.1:"$console" -sTCP:LISTEN -t)
[[ $owner =~ ^[0-9]+$ ]]
lsof -nP -a -p "$owner" -i4TCP@127.0.0.1:"$endpoint" -sTCP:LISTEN >/dev/null

# Maestro reaches the guest through this job's private ADB server (one socket per stream), so it must stay running.
server=${STUDIO_NATIVE_CROSS_PLATFORM_ADB_PID:?}
[[ $server =~ ^[0-9]+$ ]]
lsof -nP -a -p "$server" -i4TCP@127.0.0.1:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN >/dev/null

export MAESTRO_PLATFORM=android STUDIO_ANDROID_MAESTRO=1
export MAESTRO_OPTS="${MAESTRO_OPTS:+$MAESTRO_OPTS }-Duser.home=${key%/.android/adbkey}"
echo "Maestro on $serial ($expected, guest PID $owner) uses private ADB server $ANDROID_ADB_SERVER_PORT (PID $server)"
# Only the Studio client adapter may receive the guest endpoint.
[[ ${NATIVE_CROSS_PLATFORM_MAESTRO_CLI:?} == "${STUDIO_OPS:?}/native-android-maestro-client.py" ]]
exec "${NATIVE_CROSS_PLATFORM_MAESTRO_CLI:?}" --host 127.0.0.1 --port "$endpoint" --device "127.0.0.1:$endpoint" "$@"
