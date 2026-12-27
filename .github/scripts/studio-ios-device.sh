#!/bin/bash
set -euo pipefail
[[ $1 == create ]]
name=$2
runtime=${3:-}
if [[ -z $runtime ]]; then
  runtime=$(xcrun simctl --set "$SIM_SET" list runtimes -j | jq -er '
    [.runtimes[] | select(.isAvailable and (.identifier | contains(".iOS-")))]
    | sort_by(.version | split(".") | map(tonumber)) | last.identifier // empty')
fi
device=$(xcrun simctl --set "$SIM_SET" create "$name CI" "com.apple.CoreSimulator.SimDeviceType.${name// /-}" "$runtime")
# Publish the ID before booting so the cleanup step can remove a failed boot.
for key in SIM_DEVICE_ID DETOX_DEVICE_UDID MAESTRO_DEVICE_ID; do
  echo "$key=$device" >> "$GITHUB_ENV"
done
/usr/bin/perl -e 'alarm 300; exec @ARGV or die $!' xcrun simctl --set "$SIM_SET" bootstatus "$device" -b
xcrun simctl --set "$SIM_SET" ui "$device" appearance light

# On iOS 26 the multilingual keyboard can expose Return underneath its setup
# sheet. Mark both introductions seen before the first field gets focus, while
# keeping the simulator's language, keyboard layout and software keys intact.
for key in DidShowContinuousPathIntroduction MultilingualKeyboardTip; do
  xcrun simctl --set "$SIM_SET" spawn "$device" defaults write com.apple.keyboard.preferences "$key" -bool true
  value=$(xcrun simctl --set "$SIM_SET" spawn "$device" defaults read com.apple.keyboard.preferences "$key")
  echo "Keyboard preference $key=$value on $device"
  [[ $value == 1 ]]
done
