#!/bin/bash
# Run on the Studio Mac with the private simulator set and Pixel 6 image.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd -P)
cd "$root/apps/harness"
export RUNNER_TEMP="${RUNNER_TEMP:-${TMPDIR:?}}"
export HEADLESS=1 NATIVE_CI_FORCE_RUN=1 DETOX_STUDIO_LOOPBACK=1
export PATH="$root/.github/scripts/studio-bin:$root/node_modules/.bin:$PATH"

case "${1:-}" in
  ios)
    : "${SIM_SET:?}"
    if [[ -z ${NATIVE_VISUAL_IOS_APP:-} ]]; then
      bash "$root/.github/scripts/studio-ios-build.sh" Release
      export NATIVE_VISUAL_IOS_APP="$DERIVED_DATA/Build/Products/Release-iphonesimulator/thestraluitestapp.app"
    fi
    exec bun run visual:native:components ios
    ;;
  android)
    export STUDIO_ANDROID_CONSOLE_PORT="${STUDIO_ANDROID_CONSOLE_PORT:-${NATIVE_VISUAL_ANDROID_PORT:-5726}}"
    [[ "$STUDIO_ANDROID_CONSOLE_PORT" =~ ^57[0-9][02468]$ ]] || {
      echo "Expected an even Studio emulator port from 5700 to 5798" >&2
      exit 2
    }
    export NATIVE_VISUAL_ANDROID_PORT="$STUDIO_ANDROID_CONSOLE_PORT"
    if [[ -z ${JAVA_HOME:-} ]]; then
      export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
    fi
    export PATH="$JAVA_HOME/bin:$PATH"
    export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
    export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
    if [[ -z ${NATIVE_VISUAL_ANDROID_APK:-} ]]; then
      bunx --no-install expo prebuild --no-install --platform android
      bash ../../tests/e2e/native/prepare-detox-android.sh
      # Only the test host needs the instrumentation socket on loopback.
      mkdir -p android/app/src/release/res/xml
      cat > android/app/src/release/AndroidManifest.xml <<'MANIFEST'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:networkSecurityConfig="@xml/visual_loopback" />
</manifest>
MANIFEST
      cat > android/app/src/release/res/xml/visual_loopback.xml <<'NETWORK'
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">localhost</domain>
    <domain includeSubdomains="false">127.0.0.1</domain>
  </domain-config>
</network-security-config>
NETWORK
      # Re-read the new release source set even if a previous build saw no
      # manifest here. Without the loopback policy the test app cannot connect.
      (cd android && ./gradlew --no-daemon --no-watch-fs --no-configuration-cache \
        -I ../../../tests/e2e/native/android-init.gradle -PreactNativeArchitectures=arm64-v8a \
        -DtestBuildType=release :app:assembleRelease :app:assembleReleaseAndroidTest)
      export NATIVE_VISUAL_ANDROID_TEST_APK="$PWD/android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk"
    fi
    export ANDROID_ADB_SERVER_PORT="${ADB_PORT:-19115}"
    export ANDROID_SERIAL="emulator-$NATIVE_VISUAL_ANDROID_PORT"
    export ADB_SERVER_SOCKET="tcp:localhost:$ANDROID_ADB_SERVER_PORT"
    # Share the device lock with the other Studio lanes through ADB shutdown.
    mkdir -p "${A107:?}/cache/studio-ci"
    exec /usr/bin/lockf -k "$A107/cache/studio-ci/maestro-7001.lock" \
      /bin/bash "$root/.github/scripts/studio-adb.sh" "$ANDROID_ADB_SERVER_PORT" \
      native-components bun run visual:native:components android
    ;;
  *) echo 'Expected ios or android' >&2; exit 2 ;;
esac
