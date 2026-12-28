# Quality gates

From the repository root, run `bun run gates` for every gate or `bun run gates conflict-markers` for one. Run `bun run gates:gate-runner` to typecheck the gate scripts, exercise the foundation tests and scan the tree. Any finding outside its allowance, invalid baseline or gate error exits non-zero. An all-gates run also reports baseline files whose gate has been removed.

## Add a gate

1. Create `repo/ci/probes/<name>.gate.ts` using a lowercase name with digits or hyphens. Export a default object satisfying `Gate` from `./run`, or the named exports `name`, `description` and `run`. The exported name must match the filename.
2. Implement `async run()` against the repository at `process.cwd()`. Return `{ violations, notes }`. Give each violation a repository-relative `path` with forward slashes, a stable `rule` and a `snippet` identifying the offending expression. Optional `line` and `message` fields make the diagnostic actionable. Return notes as strings. Throw if a required scan or external tool fails.
3. Add a root script `"gates:<name>": "bun run gates <name>"`. Register its check and fixtures in the reviewed Studio profile. The local gate scripts are diagnostic helpers. Only `cie run --tier block` runs the complete profile.

The working example scans text files under `code/` for opening or closing Git conflict markers. It includes tracked and non-ignored untracked files. In a plain source export it uses Git's filesystem scan and honors ignore rules. [Gate implementation](./conflict-markers.gate.ts)

## Review a baseline

An absent baseline means zero allowances. Fix safe violations in shipped library code first. For a gate's first reviewed baseline, run the explicit local command below with a reason that applies to every finding it captures. Inspect the generated rows before committing them.

```sh
bun run gates <name> --write-baseline --reason 'The legacy demo still needs its measured row height.' --expires 2027-02-01
```

The writer creates `repo/ci/baselines/<name>.json` once and refuses to replace an existing review. CI and GitHub Actions disable writes. For a file that already exists, review the diagnostic fingerprint and edit the individual row. Remove stale rows and reduce surplus counts when fixing findings.

- The file contains an `entries` array. Each row needs a lowercase SHA-256 `fingerprint`, the exact `path` and `rule`, `owner` set to `thestral-ui`, a specific `reason` and a real `expires` date in `YYYY-MM-DD` format. The global maximum is **2027-03-01**. A file or row may set an earlier `"retire-by"`. Expiry begins at 00:00 UTC on the stated date.
- `fingerprint(violation, occurrence)` hashes the path, rule, normalized snippet and one-based occurrence among identical sites. The matcher trims the snippet and normalizes line endings. It folds whitespace runs for plain expressions and preserves interior spacing when the snippet contains quotes, backticks or slashes, which can delimit literals. Use a snippet that distinguishes the expression and its scope when those affect the rule. Emit identical sites in source order. Moving lines or interleaving other diagnostics preserves their fingerprints.
- A row grants one occurrence by default. An optional positive integer `count` grants successive occurrences of the same site starting at that row's fingerprint. A missing anchor is **stale**. A partly consumed or overlapping allowance is **surplus**. Extra occurrences are **new**. Duplicate fingerprints, expiry, and all three mismatch categories fail the gate.

## Review dependency and web size policy

[Licence choices](../licences.toml) apply by package name and declared alternatives. Check the [third-party notice](../../../LICENSE) when changing an attribution. Classify every published package in `[published]`. Use `runtime` for any app entry and `tooling` for build-machine tools. The production SBOM follows packed dependencies and optional dependencies. A runtime path always wins over a tooling path. Only unmodified registry distributions of the listed CSS compiler and separate image libraries qualify for the tooling allowance. Resolved peers stay in the inventory with their digests. Components reachable only through peers have `thestralui:license-scope` set to `consumer`, so the consumer evaluates their licences.

[Web budgets](../web-budgets.json) record the two starter measurements and 23 family costs in gzip bytes. The starter inventory lists the exact changes from the [previous basket](../../../tests/perf/web/default-app-size-baseline.json). Both the build and Chromium transfer gates enforce the cold limit. The packed gate applies the reviewed family ceilings alongside the existing checks for named imports, export types and retained modules. All other families keep their standard bands.

For new public imports, add their measured gzip and Brotli sizes and export probe to `entries` in the [web budgets](../web-budgets.json). The packed gate verifies those measurements against the build and rejects duplicate rows from the [original reference](../../../tests/perf/web/entry-size-baseline.json). Subsequent changes must preserve the probe and can only lower the reference sizes.

Use the pinned Node version and set `PERFORMANCE_BUDGETS_BASE_REF` to the reviewed predecessor. A lower ceiling can follow a measured improvement. A higher ceiling or a missing reviewed family fails the comparison.

## Prove the gate can fail

Add a clean source tree under a fixture directory. In a Bun test under `repo/ci/probes`, pass the fixture path, gate name, mutation and expected diagnostic to `assertGateFails`. The helper copies the source into a temporary directory, links the real gate and runs the CLI before and after the mutation. Both the exit status and the diagnostic must match. The temporary tree is removed even when the test fails. Gates with their own CLI can pass both process results and a diagnostic pattern to `proveGateRejection`. The `gate-canaries` gate executes the tests and compares their successful mutation proofs with every discovered gate.

```ts
import { test } from 'bun:test'
import { appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { assertGateFails } from './self-test'

test('reports an unresolved conflict', async () => {
  await assertGateFails(
    join(import.meta.dir, 'fixtures/source'),
    'conflict-markers',
    root => appendFile(join(root, 'code/example.ts'), '<<<<<<< local\n'),
    /new .*code\/example\.ts:2 .*conflict-marker/
  )
})
```

## Native timing

The shared Studio emulator showed about ±25–45% timing variation. A 5% slowdown
was lost in that noise, and a 95% detection target at the tolerance boundary
gave no useful protection. Each change now has to pass exact work counters.
The proof requires a passing base comparison, a failing extra-render canary
and the existing false-alarm test. Timing intervals are advisory on changes.
Nightly runs enforce absolute limits.

### Running the gate

Use a clean checkout with dependencies matching `bun.lock`, the Android SDK,
API 36 default image, Expo template and Gradle artifacts already installed.
Set `ANDROID_HOME` and `ANDROID_AVD_HOME` to the runner's directories. On the
shared Studio set `NATIVE_TIMING_BUDGETS_EMULATOR_PORT=5700`. An explicit port
must be vacant in both ADB inventories and both sockets must be free. Automatic
selection requires an empty inventory. The runner checks the process, AVD name,
serial and boot ID. It removes its private AVD on exit.

Each command accepts a new evidence directory. `NATIVE_TIMING_HOME` defaults
to `.thestralui/native-timing` and holds the evidence and nightly history.

| Command | What it checks |
| --- | --- |
| `bun run gates:native-timing-budgets:offline` | Typecheck, parser and protocol tests, replay, gate mutation and probe pins. |
| `bun run timing:power` | Historical false alarms and paired controls and extra-render injections using recorded Studio timings. |
| `bun run timing:aa` | Compare the same base APK in both arms. Expect PASS. |
| `bun run timing:canary` | Build the base with one extra React update after each label commit. Expect FAIL with exit 1 and verify `detectedExtraRender` in `canary.json`. |
| `bun run timing:pr` | Compare the merge base with `origin/main` against HEAD. Exit 0 on PASS and 1 on a regression or runner error. |
| `bun run gates:native-timing` | Collect and verify PR evidence, or replay the directory in `NATIVE_TIMING_BUDGETS_EVIDENCE_DIR`. A plain source export checks pins only. |
| `bun run timing:nightly` | Measure `origin/main` on the emulator. Use `--merged-tip` for an explicit HEAD check, or `--serial USB_SERIAL` for a physical phone. |
| `bun run timing:suite --merged-tip` | Require A/A PASS, a verified canary FAIL, PR PASS and nightly PASS on HEAD. |

### Exact comparisons

The runner builds archived revisions with identical probes and the production
profiling renderer. Six adjacent pairs alternate AB and BA. Each round checks
the installed APK, animation scales, warm interactions, visible label updates
and gesture order. Each pair compares each of 12 interactions separately.

- `press` counts Profiler commits and JS-requested Fabric layout passes at
  `completeRoot`. The canary schedules a second state update after the first
  commit. Its proof requires exactly one additional commit on all 72 presses.
- `scroll` counts committed frames in which the scroll view draws during
  each of 12 one-viewport moves. The probe waits for the last timed fling to
  settle, warms both offsets, then alternates direction and verifies every
  destination. Each move ends after six quiet display ticks. A cancelled
  traversal or an unrelated window redraw cannot add a scroll frame.
- React Native 0.88 exposes long tasks by duration and has no complete count
  of JS-thread tasks. The comparator requires all interactions on both arms
  whenever a task counter is supplied.

Any increase fails with scenario, counter, round, interaction and before/after
counts. Decreases pass and cannot offset another increase. There are no
counter waivers. Invalid, incomplete, reused or substituted evidence fails
verification. Replay checks both revisions, probe pins, device and worker
cleanup and recomputes every result from retained traces.

The six advisory 95% intervals resample adjacent pairs together. Frame and
input latency use the head/base ratio of median p95s. Deadline misses use the
difference in median fractions in percentage points. Press latency runs from
release to the frame showing the updated label. Scroll latency uses the oldest
batched touch sample. Neither interval width, elapsed time nor a host load
spike can change a counter verdict or cause a comparison retry.

### Nightly limits and commit search

The emulator reference retains the 20 verified clean rounds from
`d81f665d7`. The original raw evidence can be audited with the matching
runner at `56bc235dd`. Each new calibration records the source revision,
APK identity, fingerprint, raw digest and all trials. Verify a proposed
budget against its retained evidence with
`bun repo/ci/probes/native-timing.gate.ts --check-reference <nightly-directory>`.
The median of 20 clean rounds must stay within 1.25 times the reference
median for milliseconds and the reference median plus 0.03 for misses.
The gate rejects raised limits. A separate physical-low-end calibration
is required for the owner's USB phone. An unfamiliar fingerprint produces
an uncalibrated result and a proposed budget for review.

Host samples cover each round. Load per core above 0.85 or another process
above 400% CPU marks a spike. Nightly and commit search retain the trace,
wait five seconds and retry the same slot within a 20-minute wait budget.
Exhaustion returns blocked-by-noise with exit 2. Missing samples, gaps over
15 seconds and concurrent builds in this checkout invalidate evidence.

Keep `nightly.jsonl` across runs or select a series with `--history file`.
Each entry records revision, profile, fingerprint, medians, breaches and
evidence path. On a breach, search first-parent history between the last good
and first bad run on matching hardware. Remeasure the bad endpoint and each
midpoint against the same absolute limits. Search samples have separate
receipts and never append to the nightly series. Missing history, an
unreproduced breach or noise leaves the culprit unresolved.
