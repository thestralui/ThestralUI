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

## Translucent presentations

For a static comparison, use the same UIKit transition setting in both processes.
Apple’s sample can present immediately while the application animates its sheet
or alert. Waiting for the presentation to finish can still leave the material
sampled from different frames. Build the companion alongside the clock helper.

```sh
xcrun --sdk iphonesimulator clang -target arm64-apple-ios17.0-simulator \
  -dynamiclib -fobjc-arc -fblocks -framework UIKit -framework Foundation \
  Instant.m -o "$phase_dir/Instant.dylib"
codesign --force --sign - "$phase_dir/Instant.dylib"
```

For alerts, sheets and glass, set `SIMCTL_CHILD_DYLD_INSERT_LIBRARIES` to
`"$phase_dir/Instant.dylib"` on both launches. For the active text field, use
`"$phase_dir/Instant.dylib:$phase_dir/FixedPhase.dylib"` and set
`SIMCTL_CHILD_REVIEW_FREEZE=Field`. Clear the previous review-animation
marker before launch and check for `transitions off` in Documents/review-animation
after launch. Check the frozen-phase marker too when using both helpers.
Capture the spinner with the clock helper alone. Leave every helper out of
interaction tests, app binaries and library builds.
