# Running the iOS harness with Detox

Use a Mac with Xcode, an installed iPhone simulator runtime, CocoaPods and
`applesimutils`. Install the repository dependencies first. Run the following
commands in [the harness](../../../apps/harness/) to run the full suite or
match tests by name.

```sh
bun run detox:run:ios
bun run detox:run:ios "Sheet"
```

The [runner](../../../tests/e2e/native/run-detox.sh) checks the native project,
builds the app when needed, starts Metro and stops the Metro process it started.
The [Detox configuration](../../../tests/e2e/native/.detoxrc.js) uses one
worker to avoid simulator lock contention.

## Choose a simulator

Set `DETOX_DEVICE_UDID` to use an assigned simulator. Otherwise the runner
uses `DETOX_DEVICE` or defaults to the iPhone 16 model. On a shared machine,
use only the device and Metro port allocated to you.

```sh
DETOX_DEVICE_UDID="$SIMULATOR_UDID" DETOX_METRO_PORT="$METRO_PORT" bun run detox:run:ios
```

## Diagnose a failure

- Metro uses port 9034 by default. Look for `metro-detox.log` in `RUNNER_TEMP`
  or `TMPDIR` when the runner starts it.
- Review the failing screenshots and UI hierarchies in
  [the native test directory](../../../tests/e2e/native/) under `artifacts/`.
  Use `await device.takeScreenshot('name')` in a test to capture another state.
- After an Xcode upgrade, rebuild the Detox framework cache with
  `bun run detox clean-framework-cache` and `bun run detox build-framework-cache`.
