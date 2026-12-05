#!/bin/bash
set -euo pipefail
# Source in a Studio step. The optional SDK package is a complete ARM system image.
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
test -x "$JAVA_HOME/bin/java"
export PATH="$JAVA_HOME/bin:$PATH"
if [[ -n ${GITHUB_ENV:-} ]]; then
  echo "JAVA_HOME=$JAVA_HOME" >> "$GITHUB_ENV"
  echo "$JAVA_HOME/bin" >> "$GITHUB_PATH"
fi
if [[ -n ${1:-} ]]; then
  export ANDROID_HOME="$HOME/Library/Android/sdk" ANDROID_USER_HOME="$HOME/.android"
  export ANDROID_SDK_ROOT="$ANDROID_HOME" ANDROID_ADB_SERVER_PORT="${ANDROID_ADB_SERVER_PORT:-5107}"
  export ANDROID_TMP="$TMPDIR"
  export ANDROID_ADB_LOG_PATH="$TMPDIR/studio-adb-$ANDROID_ADB_SERVER_PORT.log"
  mkdir -p "$ANDROID_HOME" "$ANDROID_USER_HOME"
  sdkmanager --sdk_root="$ANDROID_HOME" 'cmdline-tools;latest' emulator platform-tools "$1" </dev/null
  test -x "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager"
  test -x "$ANDROID_HOME/emulator/emulator"
  test -x "$ANDROID_HOME/platform-tools/adb"
  image_dir=$(tr ';' '/' <<< "$1")
  test -f "$ANDROID_HOME/$image_dir/package.xml"
  export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
  if [[ -n ${GITHUB_ENV:-} ]]; then
    for key in ANDROID_HOME ANDROID_SDK_ROOT ANDROID_USER_HOME ANDROID_ADB_SERVER_PORT ANDROID_ADB_LOG_PATH ANDROID_TMP; do
      echo "$key=${!key}" >> "$GITHUB_ENV"
    done
    for dir in platform-tools emulator cmdline-tools/latest/bin; do
      echo "$ANDROID_HOME/$dir" >> "$GITHUB_PATH"
    done
  fi
fi
