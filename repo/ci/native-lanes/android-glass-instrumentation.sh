#!/usr/bin/env bash
# After deploying the Glass androidTest APK to the gate emulator, run
# ANDROID_SERIAL=emulator-5554 repo/ci/native-lanes/android-glass-instrumentation.sh results.log
# The caller collects the chart images and verifies the full case roster from the log.
set -euo pipefail

: "${ANDROID_SERIAL:?Select the gate emulator}"
log=${1:?Supply an instrumentation log path}
device() { adb -s "$ANDROID_SERIAL" shell "$@"; }
read_scale() { device settings get global "$1" | tr -d '\r'; }

# Glass exercises real ValueAnimator transitions as well as explicit reduced motion.
# Only window and activity transitions can be disabled for this suite.
keys=(animator_duration_scale transition_animation_scale window_animation_scale)
scales=(1.0 0 0)
original=()
for key in "${keys[@]}"; do
  value=$(read_scale "$key")
  [[ $value == null || $value =~ ^[0-9]+([.][0-9]+)?$ ]]
  original+=("$value")
done

restore_scales() {
  local status=$? i
  for i in "${!keys[@]}"; do
    if [[ ${original[i]} == null ]]; then
      device settings delete global "${keys[i]}" || status=1
    else
      device settings put global "${keys[i]}" "${original[i]}" || status=1
    fi
    [[ $(read_scale "${keys[i]}") == "${original[i]}" ]] || status=1
  done
  exit "$status"
}
trap restore_scales EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

for i in "${!keys[@]}"; do
  device settings put global "${keys[i]}" "${scales[i]}"
  actual=$(read_scale "${keys[i]}")
  echo "${keys[i]}=$actual"
  [[ $actual == "${scales[i]}" ]]
done

device am instrument -w -r -e chartEvidence true \
  ui.thestral.presentation.test/androidx.test.runner.AndroidJUnitRunner >"$log" 2>&1

# adb can exit successfully after JUnit failures or skipped tests.
grep -Eq '^OK \([1-9][0-9]* tests?\)$' "$log"
grep -qx 'INSTRUMENTATION_CODE: -1' "$log"
if grep -q '^INSTRUMENTATION_STATUS_CODE: -' "$log"; then exit 1; fi
