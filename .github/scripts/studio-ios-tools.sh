#!/bin/bash
set -euo pipefail
cd "${GITHUB_WORKSPACE:?}"
tools=$(mktemp -d "${RUNNER_TEMP:?}/ios-tools.XXXXXX")
case "$1" in
  detox)
    gh release download 0.9.12 --repo wix/AppleSimulatorUtils --pattern '*arm64*' --output "$tools/applesimutils.tgz"
    echo "3373d85ea6051e77865b0a22960eb0b5d63f3126c7c99232d0b6b9c83ee2c133  $tools/applesimutils.tgz" | shasum -a 256 -c -
    tar -xzf "$tools/applesimutils.tgz" -C "$tools" applesimutils/0.9.12/bin/applesimutils
    test -x "$tools/applesimutils/0.9.12/bin/applesimutils"
    echo "$tools/applesimutils/0.9.12/bin" >> "$GITHUB_PATH"
    # The registry package supplies prebuilt iOS frameworks and XCTest binaries.
    test -f node_modules/detox/Detox-ios-framework.tbz
    test -f node_modules/detox/Detox-ios-xcuitest.tbz
    bunx --no-install detox build-framework-cache
    ;;
  maestro)
    curl -fLsS --retry 3 https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.3.0/maestro.zip -o "$tools/maestro.zip"
    echo "aaf524c6bcd456013855b1337464f964d9a65e2fb88861affea9b4c014644e50  $tools/maestro.zip" | shasum -a 256 -c -
    unzip -q "$tools/maestro.zip" -d "$tools"
    echo "$tools/maestro/bin" >> "$GITHUB_PATH"
    ;;
  *) exit 2 ;;
esac
