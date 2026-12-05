#!/bin/bash
set -euo pipefail
repo=${GITHUB_WORKSPACE:?}
case "$1" in
  native)
    cd "$repo/code/test-app"
    client=--dev-client
    bundle=com.thestralui.thestraluitestapp
    app="$RUNNER_TEMP/thestraluitestapp.app"
    ;;
  go)
    cd "$repo/code/test-app-go"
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
xcrun simctl --set "$SIM_SET" install "$SIM_DEVICE_ID" "$app"
xcrun simctl --set "$SIM_SET" get_app_container "$SIM_DEVICE_ID" "$bundle" app
if [[ $1 == go ]]; then
  # SDK 58 shows its native developer tutorial over the fixture on first launch.
  data=$(xcrun simctl --set "$SIM_SET" get_app_container "$SIM_DEVICE_ID" "$bundle" data)
  xcrun simctl --set "$SIM_SET" spawn "$SIM_DEVICE_ID" defaults write "$data/Library/Preferences/$bundle" \
    EXDevMenuIsOnboardingFinished -bool true
fi
# All checked-in flows attach to port 9034.
if lsof -nP -iTCP:9034 -sTCP:LISTEN; then echo 'Metro port 9034 is in use' >&2; exit 1; fi
# The single-device Maestro CLI connects to its XCTest driver on port 7001.
# Start the signed simulator runner shipped inside the verified CLI archive.
if lsof -nP -iTCP:7001 -sTCP:LISTEN; then echo 'Maestro port 7001 is in use' >&2; exit 1; fi
driver=$(mktemp -d "$RUNNER_TEMP/maestro-driver.XXXXXX")
cli=$(command -v maestro)
unzip -p "$(dirname "$cli")/../lib/maestro-ios-driver.jar" \
  driver-iPhoneSimulator/Debug-iphonesimulator/maestro-driver-iosUITests-Runner.zip > "$driver/runner.zip"
unzip -q "$driver/runner.zip" -d "$driver"
xcrun simctl --set "$SIM_SET" install "$SIM_DEVICE_ID" "$driver/maestro-driver-iosUITests-Runner.app"
SIMCTL_CHILD_PORT=7001 xcrun simctl --set "$SIM_SET" launch --terminate-running-process \
  "$SIM_DEVICE_ID" dev.mobile.maestro-driver-iosUITests.xctrunner
export MAESTRO_PLATFORM=ios USE_XCODE_TEST_RUNNER=1
export METRO_PID_FILE="$RUNNER_TEMP/metro-pid" BUNDLE_ID="$bundle" MAESTRO_APP_PATH="$app"
EXPO_NO_TELEMETRY=1 bunx --no-install expo start "$client" --offline --port 9034 --reset-cache > "$RUNNER_TEMP/metro.log" 2>&1 &
metro=$!
echo "$metro" > "$METRO_PID_FILE"
xcrun simctl --set "$SIM_SET" spawn "$SIM_DEVICE_ID" log stream --level error > "$RUNNER_TEMP/simulator-errors.log" 2>&1 &
logger=$!
trap 'kill "$metro" "$logger" 2>/dev/null || true' EXIT
for ((i=0; i<90; i++)); do
  kill -0 "$metro" || { cat "$RUNNER_TEMP/metro.log"; exit 1; }
  if curl -fsS http://127.0.0.1:9034/ -H 'Expo-Platform: ios' -o "$RUNNER_TEMP/manifest.json"; then break; fi
  sleep 2
done
url=$(jq -er '.launchAsset.url' "$RUNNER_TEMP/manifest.json")
curl -fsS --max-time 900 "$url" -o /dev/null
if [[ $1 == native ]]; then
  MAX_ATTEMPTS=1 SKIP_FLOWS='' bash "$repo/.github/scripts/run-maestro-flows.sh" ./flows/WarmUp.yaml
fi
bash "$repo/.github/scripts/run-maestro-flows.sh"
