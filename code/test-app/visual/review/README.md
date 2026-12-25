# Fixed animation phase for iOS reviews

Use this helper only when capturing the spinner or the active text field on a simulator.
Run the same helper in both the bare UIKit example and the ThestralUI example. It pauses
the repeating Core Animation keyframes at 1/16 of their first cycle. UIKit still draws
the control and the entire screenshot comes from the simulator.

Build the companion once from this directory.

```sh
phase_dir=$(mktemp -d)
xcrun --sdk iphonesimulator clang -target arm64-apple-ios17.0-simulator \
  -dynamiclib -fobjc-arc -fblocks -framework Foundation -framework UIKit \
  -framework QuartzCore FixedPhase.m -o "$phase_dir/FixedPhase.dylib"
codesign --force --sign - "$phase_dir/FixedPhase.dylib"
```

Set `device` to the simulator you own, `bundle` to the app being captured, and
`sample` to `Spinner` or `Field`. Pass the app's usual launch arguments to this function.
For the ThestralUI field example, activate the rename prompt after launch.

```sh
launch_review_sample() {
  marker="$(xcrun simctl get_app_container "$device" "$bundle" data)/Documents/frozen-phase"
  rm -f "$marker"
  SIMCTL_CHILD_DYLD_INSERT_LIBRARIES="$phase_dir/FixedPhase.dylib" \
    SIMCTL_CHILD_REVIEW_FREEZE="$sample" \
    xcrun simctl launch --terminate-running-process "$device" "$bundle" "$@"
}
```

Wait for the marker to contain the sample name. If it does not appear within 12 seconds,
fail the capture. Allow the launch UI to disappear and the keyboard to settle. Take
two complete screenshots at least 400 ms apart and check the animation is stationary.
Keep the original PNGs for comparisons and remove the temporary companion after use.
