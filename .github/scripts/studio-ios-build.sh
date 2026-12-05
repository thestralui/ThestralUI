#!/bin/bash
set -euo pipefail
if [[ ${RUNNER_ENVIRONMENT:-} == github-hosted ]]; then
  exec /bin/bash "$(dirname "$0")/hosted-ios-build.sh" "$@"
fi
case "$1" in Debug|Release) ;; *) exit 2 ;; esac
scripts=$(cd "$(dirname "$0")" && pwd -P)
configuration=$1
scheme=thestraluitestapp
destination='generic/platform=iOS Simulator'
if [[ ${2:-} == --prepared ]]; then
  [[ $# == 4 ]]
  scheme=${3:?}
  destination=${4:?}
else
  [[ $# == 1 ]]
  cd "${GITHUB_WORKSPACE:?}/code/test-app"
  bunx --no-install expo prebuild --platform ios --no-install
  pod install --project-directory=ios
fi
test -d "ios/$scheme.xcworkspace"
# Swift cannot apply another process sandbox inside the Studio profile.
# Only the configurations that load Expo's pinned macro executable need this.
ruby -e '
  Dir.glob("ios/Pods/Target Support Files/*/*.xcconfig").each do |file|
    config = File.read(file)
    plugin = %r{-load-plugin-executable "[^"]+/ExpoModulesMacros#ExpoModulesMacros"}
    next if !config.match?(plugin) || config.include?("-Xfrontend -disable-sandbox")
    File.write(file, config.sub(plugin) { |flag| "-Xfrontend -disable-sandbox #{flag}" })
  end'
tool_dir=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:?}}/ios-build-tools.XXXXXX")
trap 'rm -rf "$tool_dir"' EXIT
# Xcode clears the environment when it launches SwiftPM's manifest compiler.
manifest_swiftc=$(xcrun --find swiftc)
printf '#!/bin/bash\nexport TMPDIR=%q\nexec %q "$@" -module-cache-path %q\n' \
  "$TMPDIR" "$manifest_swiftc" "${DERIVED_DATA:?}/ModuleCache.noindex" > "$tool_dir/swiftc"
# A pooled Interface Builder process can carry another listener's file restrictions.
# Start Apple's tools in this build's own sandbox, including during symbol generation.
for tool in actool ibtool; do
  executable=$(xcrun --find "$tool")
  printf '#!/bin/bash\nexport IBToolNeverDeque=1\nexec %q "$@"\n' "$executable" > "$tool_dir/$tool"
done
chmod +x "$tool_dir"/{swiftc,actool,ibtool}
xcodebuild -derivedDataPath "${DERIVED_DATA:?}" -workspace "ios/$scheme.xcworkspace" \
  -scheme "$scheme" -configuration "$configuration" -sdk iphonesimulator -jobs "${CMAKE_BUILD_PARALLEL_LEVEL:-6}" \
  -destination "$destination" ARCHS=arm64 ONLY_ACTIVE_ARCH=YES RCT_REMOVE_LEGACY_ARCH=1 \
  TMPDIR="${TMPDIR:?}" CFFIXED_USER_HOME="${HOME:?}" DERIVED_DATA="$DERIVED_DATA" SIM_SET="${SIM_SET:?}" \
  ASSETCATALOG_EXEC="$tool_dir/actool" IBC_EXEC="$tool_dir/ibtool" \
  STUDIO_SWIFT_MANIFEST_COMPILER="$tool_dir/swiftc" \
  STUDIO_JSI_INFO_PLIST="$scripts/studio-expo-jsi-info.plist"
app="$DERIVED_DATA/Build/Products/$configuration-iphonesimulator/$scheme.app"
test -x "$app/$scheme"
if [[ ${2:-} == --prepared ]]; then exit 0; fi
echo "DETOX_IOS_APP_PATH=$app" >> "$GITHUB_ENV"
echo "MAESTRO_APP_PATH=$app" >> "$GITHUB_ENV"
