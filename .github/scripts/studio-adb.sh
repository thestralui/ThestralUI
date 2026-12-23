#!/bin/bash
set -euo pipefail

# Start an empty loopback server and admit only explicitly registered emulators.
export ANDROID_ADB_SERVER_PORT="$1" ADB_LOCAL_TRANSPORT_MAX_PORT=1 ADB_MDNS=0
usb_selector=$2
shift 2
export ANDROID_ADB_LOG_PATH="$RUNNER_TEMP/studio-adb-$ANDROID_ADB_SERVER_PORT.log"
adb_home=
adb_pid=
cleanup() {
  if [[ -n $adb_pid ]]; then
    if [[ -n $adb_home ]] && lsof -nP -a -p "$adb_pid" -i4TCP@127.0.0.1:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN >/dev/null; then
      kill -CONT "$adb_pid" 2>/dev/null || true
    fi
    kill "$adb_pid" 2>/dev/null || true
    wait "$adb_pid" 2>/dev/null || true
  fi
  if [[ -n $adb_home ]]; then rm -rf "$adb_home"; fi
}
trap cleanup EXIT
# A cancelled job can leave its ADB server listening on this port. Reclaim it only when it is an
# orphaned ADB server (re-parented to launchd); a live job's server always has a parent.
for stale in $(lsof -nP -t -i4TCP@127.0.0.1:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN 2>/dev/null); do
  if grep -qx "$stale" < <(pgrep -P 1 -f "adb -L tcp:(localhost:)?$ANDROID_ADB_SERVER_PORT "); then
    echo "::warning title=ADB port::Stopped orphaned ADB server $stale on port $ANDROID_ADB_SERVER_PORT."
    kill "$stale" 2>/dev/null || true
    sleep 2
  fi
done
# Likewise an emulator from a cancelled job keeps its console port; reclaim only orphans.
if [[ -n ${STUDIO_ANDROID_CONSOLE_PORT:-} ]]; then
  for stale in $(pgrep -P 1 -f "qemu-system[^ ]* .*-ports $STUDIO_ANDROID_CONSOLE_PORT,"); do
    echo "::warning title=Emulator port::Stopped orphaned emulator $stale on console $STUDIO_ANDROID_CONSOLE_PORT."
    kill "$stale" 2>/dev/null || true
    sleep 3
    kill -9 "$stale" 2>/dev/null || true
  done
fi
if [[ ${NATIVE_CROSS_PLATFORM_LANE:-} == standard || ${NATIVE_CROSS_PLATFORM_LANE:-} == low-end ]]; then
  adb_home=$(mktemp -d "$RUNNER_TEMP/native-cross-platform-adb-XXXXXX")
  mkdir -m 700 "$adb_home/.android"
  export STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY="$adb_home/.android/adbkey"
  (umask 077; adb keygen "$STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY")
  printf 'native-cross-platform ADB public key SHA-256 '
  awk '{printf "%s", $1}' "$STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY.pub" | shasum -a 256
fi
(
  if [[ -n $adb_home ]]; then
    export HOME="$adb_home" CFFIXED_USER_HOME="$adb_home" ANDROID_SDK_HOME="$adb_home"
    export ANDROID_USER_HOME="$adb_home/.android" ADB_VENDOR_KEYS="$STUDIO_NATIVE_CROSS_PLATFORM_ADB_KEY"
  fi
  exec adb -L "tcp:localhost:$ANDROID_ADB_SERVER_PORT" --one-device "$usb_selector" server nodaemon
) >"$ANDROID_ADB_LOG_PATH" 2>&1 &
adb_pid=$!
for ((attempt=0; attempt<30; attempt++)); do
  kill -0 "$adb_pid" || { cat "$ANDROID_ADB_LOG_PATH" >&2; exit 1; }
  if lsof -nP -a -p "$adb_pid" -iTCP:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN >/dev/null; then
    break
  fi
  sleep 1
done
lsof -nP -a -p "$adb_pid" -iTCP:"$ANDROID_ADB_SERVER_PORT" -sTCP:LISTEN >/dev/null
adb devices | awk 'NR > 1 && NF { exit 1 }'
if [[ -n $adb_home ]]; then export STUDIO_NATIVE_CROSS_PLATFORM_ADB_PID=$adb_pid; fi
"$@"
