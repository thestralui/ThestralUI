#!/bin/bash
set -euo pipefail

required=${1:?missing Xcode version}
preferred="/Applications/Xcode_$required.app/Contents/Developer"
if [[ -n ${A107:-} && -d "$A107/tools/Xcode-$required.app/Contents/Developer" ]]; then
  export DEVELOPER_DIR="$A107/tools/Xcode-$required.app/Contents/Developer"
elif [[ -d "$preferred" ]]; then
  export DEVELOPER_DIR="$preferred"
else
  export DEVELOPER_DIR="${DEVELOPER_DIR:-$(xcode-select -p)}"
fi
version=$(xcodebuild -derivedDataPath "${DERIVED_DATA:?}" -version | awk '$1 == "Xcode" {print $2}')
if [[ "$version" != "$required" ]]; then
  echo "This lane requires Xcode $required. Found Xcode $version in $DEVELOPER_DIR." >&2
  exit 1
fi
echo "DEVELOPER_DIR=$DEVELOPER_DIR" >> "${GITHUB_ENV:?}"
