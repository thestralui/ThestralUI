#!/usr/bin/env bash
# Run from the repository root, against one explicitly selected emulator.
set -euo pipefail

device() { adb -s "$ANDROID_SERIAL" "$@"; }
if [[ ! ${ANDROID_SERIAL:-} =~ ^emulator-[0-9]+$ ]] ||
   [[ $(device shell getprop sys.boot_completed 2>/dev/null | tr -d '\r') != 1 ]]; then
  echo 'Start an Android emulator and set ANDROID_SERIAL to its serial from adb devices.' >&2
  exit 1
fi
if [[ ${1:-} == --check-device ]]; then exit 0; fi

root=$PWD
abi=$(device shell getprop ro.product.cpu.abi | tr -d '\r')
(
  cd apps/harness
  bunx --no-install expo prebuild --platform android --no-clean --no-install \
    --skip-dependency-update react,react-native
  cd android
  gradle=(./gradlew --no-daemon --no-watch-fs --no-configuration-cache --max-workers 4)
  if [[ ${EXPO_OFFLINE:-} == 1 ]]; then gradle+=(--offline); fi
  "${gradle[@]}" \
    -I "$root/tests/e2e/native/android-init.gradle" -PreactNativeArchitectures="$abi" \
    :thestralui-expo-modules:assembleDebugAndroidTest :app:assembleDebug
)

device install --no-incremental -r -t apps/harness/android/app/build/outputs/apk/debug/app-debug.apk
module=packages/integrations/system-ui/expo-modules/android
device install --no-incremental -r -t "$module/build/outputs/apk/androidTest/debug/thestralui-expo-modules-debug-androidTest.apk"

log=$(mktemp "${RUNNER_TEMP:-$root/apps/harness/android/app/build}/android-glass.XXXXXX")
echo "Android instrumentation log: $log"
if ! bash repo/ci/native-lanes/android-glass-instrumentation.sh "$log"; then
  tail -80 "$log" >&2
  exit 1
fi
tail -7 "$log"
