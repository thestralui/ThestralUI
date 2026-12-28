#!/bin/bash
set -euo pipefail
if [[ ${RUNNER_ENVIRONMENT:-} == github-hosted ]]; then
  exec /bin/bash "$(dirname "$0")/hosted-ios-maestro.sh" "$@"
fi
repo=${GITHUB_WORKSPACE:?}
if [[ ${1:-} != --locked ]]; then
  /bin/bash "$(dirname "$0")/studio-maestro-reap.sh"
  exec /usr/bin/lockf -k "${A107:?}/cache/studio-ci/maestro-7001.lock" /bin/bash "$0" --locked "$@"
fi
shift
mode=${1:?}
port=7001
case "$mode" in
  native-cross-platform-detox)
    SIM_DEVICE_ID=${2:?}
    shift 2
    [[ ${1:-} == --no-install && ${2:-} == detox && ${3:-} == test ]]
    cli=${NATIVE_CROSS_PLATFORM_MAESTRO_CLI:?}
    # The pinned hierarchy command uses its own default XCTest endpoint.
    port=22087
    ;;
  native-cross-platform)
    shift
    [[ ${1:-} == --device && ${3:-} == test ]]
    SIM_DEVICE_ID=${2:?}
    cli=${NATIVE_CROSS_PLATFORM_MAESTRO_CLI:?}
    ;;
  native)
    cd "$repo/apps/harness"
    export FLOWS_DIR="${FLOWS_DIR:-$repo/tests/e2e/maestro/harness/flows}"
    client=--dev-client
    bundle=com.thestralui.thestraluitestapp
    app="$RUNNER_TEMP/thestraluitestapp.app"
    ;;
  go)
    cd "$repo/apps/expo-go"
    export FLOWS_DIR="${FLOWS_DIR:-$repo/tests/e2e/maestro/expo-go/flows}"
    client=--go
    bundle=host.exp.Exponent
    curl -fLsS --retry 3 https://github.com/expo/expo-go-releases/releases/download/Expo-Go-58.0.7/Expo-Go-58.0.7.tar.gz -o "$RUNNER_TEMP/expo-go.tar.gz"
    echo "17ab20f856c72690a750e79826ab5c90550a1441b1d1d67db6cd252af979b903  $RUNNER_TEMP/expo-go.tar.gz" | shasum -a 256 -c -
    app="$RUNNER_TEMP/Expo-Go.app"
    mkdir -p "$app"
    tar -xzf "$RUNNER_TEMP/expo-go.tar.gz" -C "$app"
    test "$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")" = "$bundle"
    # Expo CLI normally approves its exp link on the device it provisions.
    approval="$SIM_SET/$SIM_DEVICE_ID/data/Library/Preferences/com.apple.launchservices.schemeapproval"
    xcrun simctl --set "$SIM_SET" spawn "$SIM_DEVICE_ID" defaults write "$approval" \
      'com.apple.CoreSimulator.CoreSimulatorBridge-->exp' -string "$bundle"
    ;;
  *) exit 2 ;;
esac
if [[ $mode == native || $mode == go ]]; then
  cli=$(command -v maestro)
  xcrun simctl --set "$SIM_SET" install "$SIM_DEVICE_ID" "$app"
  xcrun simctl --set "$SIM_SET" get_app_container "$SIM_DEVICE_ID" "$bundle" app
  if [[ $mode == go ]]; then
    # SDK 58 shows its native developer tutorial over the fixture on first launch.
    data=$(xcrun simctl --set "$SIM_SET" get_app_container "$SIM_DEVICE_ID" "$bundle" data)
    xcrun simctl --set "$SIM_SET" spawn "$SIM_DEVICE_ID" defaults write "$data/Library/Preferences/$bundle" \
      EXDevMenuIsOnboardingFinished -bool true
  fi
  # All checked-in flows attach to port 9034.
  if lsof -nP -iTCP:9034 -sTCP:LISTEN; then echo 'Metro port 9034 is in use' >&2; exit 1; fi
fi
# Start the signed simulator runner shipped inside the verified CLI archive.
if lsof -nP -iTCP:"$port" -sTCP:LISTEN >&2; then echo "Maestro port $port is in use" >&2; exit 1; fi
[[ $SIM_DEVICE_ID =~ ^[[:xdigit:]]{8}(-[[:xdigit:]]{4}){3}-[[:xdigit:]]{12}$ ]]
driver=$(mktemp -d "$RUNNER_TEMP/maestro-driver.XXXXXX")
runner_id=dev.mobile.maestro-driver-iosUITests.xctrunner
started=false
metro=
logger=
cleanup() {
  if [[ -n $metro ]]; then kill "$metro" 2>/dev/null || true; fi
  if [[ -n $logger ]]; then kill "$logger" 2>/dev/null || true; fi
  if [[ $started == true ]]; then
    xcrun simctl --set "$SIM_SET" terminate "$SIM_DEVICE_ID" "$runner_id" >/dev/null 2>&1 || true
  fi
  rm -rf "$driver"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
unzip -p "$(dirname "$cli")/../lib/maestro-ios-driver.jar" \
  driver-iPhoneSimulator/Debug-iphonesimulator/maestro-driver-iosUITests-Runner.zip > "$driver/runner.zip"
unzip -q "$driver/runner.zip" -d "$driver"
xcrun simctl --set "$SIM_SET" install "$SIM_DEVICE_ID" "$driver/maestro-driver-iosUITests-Runner.app" >&2
launch=$(SIMCTL_CHILD_PORT="$port" xcrun simctl --set "$SIM_SET" launch --terminate-running-process "$SIM_DEVICE_ID" "$runner_id")
started=true
pid=${launch##* }
[[ $pid =~ ^[0-9]+$ ]]
for ((i=0; i<60; i++)); do
  kill -0 "$pid"
  if lsof -nP -a -p "$pid" -iTCP:"$port" -sTCP:LISTEN >/dev/null &&
    curl -fsS --max-time 2 "http://127.0.0.1:$port/status" | jq -e '.status == "ok"' >/dev/null; then
    break
  fi
  sleep 1
done
(( i < 60 )) || { echo 'The signed Maestro driver did not become ready on its simulator.' >&2; exit 1; }
export MAESTRO_PLATFORM=ios USE_XCODE_TEST_RUNNER=1
if [[ $mode == native-cross-platform-detox ]]; then
  # Keep XCTest running while Detox owns the foreground and reads the focused accessibility tree.
  STUDIO_NATIVE_CROSS_PLATFORM_HIERARCHY_DEVICE="$SIM_DEVICE_ID" STUDIO_NATIVE_CROSS_PLATFORM_HIERARCHY_PID="$pid" bunx "$@"
  exit
fi
if [[ $mode == native-cross-platform ]]; then
  "$cli" "$@"
  exit
fi
export METRO_PID_FILE="$RUNNER_TEMP/metro-pid" BUNDLE_ID="$bundle" MAESTRO_APP_PATH="$app"
EXPO_NO_TELEMETRY=1 bunx --no-install expo start "$client" --offline --port 9034 --reset-cache > "$RUNNER_TEMP/metro.log" 2>&1 &
metro=$!
echo "$metro" > "$METRO_PID_FILE"
xcrun simctl --set "$SIM_SET" spawn "$SIM_DEVICE_ID" log stream --level error > "$RUNNER_TEMP/simulator-errors.log" 2>&1 &
logger=$!
for ((i=0; i<90; i++)); do
  kill -0 "$metro" || { cat "$RUNNER_TEMP/metro.log"; exit 1; }
  if curl -fsS http://127.0.0.1:9034/ -H 'Expo-Platform: ios' -o "$RUNNER_TEMP/manifest.json"; then break; fi
  sleep 2
done
url=$(jq -er '.launchAsset.url' "$RUNNER_TEMP/manifest.json")
curl -fsS --max-time 900 "$url" -o /dev/null
if [[ $mode == native ]]; then
  SKIP_FLOWS='' bash "$repo/.github/scripts/run-maestro-flows.sh" "$FLOWS_DIR/WarmUp.yaml"
fi
bash "$repo/.github/scripts/run-maestro-flows.sh"
