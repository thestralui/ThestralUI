# Quality gates

From the repository root, run `bun run gates` for every gate or `bun run gates conflict-markers` for one. Run `bun run gates:gate-runner` to typecheck the gate scripts, exercise the foundation tests and scan the tree. Any finding outside its allowance, invalid baseline or gate error exits non-zero. An all-gates run also reports baseline files whose gate has been removed.

## Add a gate

1. Create `ci/probes/<name>.gate.ts` using a lowercase name with digits or hyphens. Export a default object satisfying `Gate` from `./run`, or the named exports `name`, `description` and `run`. The exported name must match the filename.
2. Implement `async run()` against the repository at `process.cwd()`. Return `{ violations, notes }`. Give each violation a repository-relative `path` with forward slashes, a stable `rule` and a `snippet` identifying the offending expression. Optional `line` and `message` fields make the diagnostic actionable. Return notes as strings. Throw if a required scan or external tool fails.
3. Add a root script `"gates:<name>": "bun run gates <name>"`. Register its check and fixtures in the reviewed Studio profile. The local gate scripts are diagnostic helpers. Only `cie run --tier block` runs the complete profile.

The working example scans text files under `code/` for opening or closing Git conflict markers. It includes tracked and non-ignored untracked files. In a plain source export it uses Git's filesystem scan and honors ignore rules. [Gate implementation](./conflict-markers.gate.ts)

## Review a baseline

An absent baseline means zero allowances. Fix safe violations in shipped library code first. For a gate's first reviewed baseline, run the explicit local command below with a reason that applies to every finding it captures. Inspect the generated rows before committing them.

```sh
bun run gates <name> --write-baseline --reason 'The legacy demo still needs its measured row height.' --expires 2027-02-01
```

The writer creates `ci/baselines/<name>.json` once and refuses to replace an existing review. CI and GitHub Actions disable writes. For a file that already exists, review the diagnostic fingerprint and edit the individual row. Remove stale rows and reduce surplus counts when fixing findings.

- The file contains an `entries` array. Each row needs a lowercase SHA-256 `fingerprint`, the exact `path` and `rule`, `owner` set to `thestral-ui`, a specific `reason` and a real `expires` date in `YYYY-MM-DD` format. The global maximum is **2027-03-01**. A file or row may set an earlier `"retire-by"`. Expiry begins at 00:00 UTC on the stated date.
- `fingerprint(violation, occurrence)` hashes the path, rule, normalized snippet and one-based occurrence among identical sites. The matcher trims the snippet and normalizes line endings. It folds whitespace runs for plain expressions and preserves interior spacing when the snippet contains quotes, backticks or slashes, which can delimit literals. Use a snippet that distinguishes the expression and its scope when those affect the rule. Emit identical sites in source order. Moving lines or interleaving other diagnostics preserves their fingerprints.
- A row grants one occurrence by default. An optional positive integer `count` grants successive occurrences of the same site starting at that row's fingerprint. A missing anchor is **stale**. A partly consumed or overlapping allowance is **surplus**. Extra occurrences are **new**. Duplicate fingerprints, expiry, and all three mismatch categories fail the gate.

## Review dependency and web size policy

[Licence choices](../licences.toml) apply by package name and declared alternatives. Check the [third-party notice](../../LICENSE) when changing an attribution. Classify every published package in `[published]`. Use `runtime` for any app entry and `tooling` for build-machine tools. The production SBOM follows packed dependencies and optional dependencies. A runtime path always wins over a tooling path. Only unmodified registry distributions of the listed CSS compiler and separate image libraries qualify for the tooling allowance. Resolved peers stay in the inventory with their digests. Components reachable only through peers have `thestralui:license-scope` set to `consumer`, so the consumer evaluates their licences.

[Web budgets](../web-budgets.json) record the two starter measurements and 23 family costs in gzip bytes. The starter inventory lists the exact changes from the [previous basket](../../code/comparisons/default-app-size-baseline.json). Both the build and Chromium transfer gates enforce the cold limit. The packed gate applies the reviewed family ceilings alongside the existing checks for named imports, export types and retained modules. All other families keep their standard bands.

For new public imports, add their measured gzip and Brotli sizes and export probe to `entries` in the [web budgets](../web-budgets.json). The packed gate verifies those measurements against the build and rejects duplicate rows from the [original reference](../../code/comparisons/entry-size-baseline.json). Subsequent changes must preserve the probe and can only lower the reference sizes.

Use the pinned Node version and set `PERFORMANCE_BUDGETS_BASE_REF` to the reviewed predecessor. A lower ceiling can follow a measured improvement. A higher ceiling or a missing reviewed family fails the comparison.

## Prove the gate can fail

Add a clean source tree under a fixture directory. In a Bun test under `ci/probes`, pass the fixture path, gate name, mutation and expected diagnostic to `assertGateFails`. The helper copies the source into a temporary directory, links the real gate and runs the CLI before and after the mutation. Both the exit status and the diagnostic must match. The temporary tree is removed even when the test fails. Gates with their own CLI can pass both process results and a diagnostic pattern to `proveGateRejection`. The `gate-canaries` gate executes the tests and compares their successful mutation proofs with every discovered gate.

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

The owner approved replacement of the native timing gate on 2026-12-27, saying
“do it”. The approval covers the move from three parent trials, a fixed PR
reference, an outlier veto and an empty host to interleaved Android measurements,
per-press counters, noise admission and a separate nightly budget. It also covers
the corresponding runner, evidence checks, probe pins and canaries. The
no-weakening judge compares assertion syntax, so the replacement requires review
of the changed checks in `native-timing.gate.ts`, `device.ts` and `measure.ts`.
The judge has no automatic approval switch. The existing baseline process above
still applies. No other gate has an exception for this work.

| Replaced checks under review | Current proof |
| --- | --- |
| The gate's pending reference, calibration and revision checks | The nightly policy verifies derived limits. PR replay binds every raw round to HEAD, the merge base and the pinned probes. |
| Empty ADB inventory and first-device selection | Both inventories and the console socket pair must be free for the selected port. A unique AVD name, boot ID and process ownership bind the selected serial. |
| Three trials, fixed calibration and APK reuse | Every accepted and tagged trace is replayed through admission, ABBA and sequential stopping. Each install must match the retained APK. A prior session cannot qualify a new PR. |

### Running the gate

Run from a clean checkout with the workspace dependencies, SDK, API 36 default
system image, Gradle cache and Expo template already present. Set
`ANDROID_HOME` and `ANDROID_AVD_HOME` to the runner's own SDK and AVD directory.
`NATIVE_TIMING_HOME` selects the evidence and history directory. The default
is the ignored `.thestralui/native-timing/` directory outside the release packages.
Each live command accepts a new evidence directory as a positional argument.

| Command | Purpose |
| --- | --- |
| `bun run gates:native-timing-budgets:offline` | Typecheck the runner and test the parser, protocol, replay, canaries and budget pins without a device. |
| `bun run timing:pr` | Measure the merge base of HEAD and origin/main against HEAD. Exit 0 for PASS, 1 for FAIL or a runner error, 2 for blocked-by-noise. |
| `bun run gates:native-timing` | Collect and verify current PR evidence, or replay `NATIVE_TIMING_BUDGETS_EVIDENCE_DIR` when supplied. A plain source export can check pins only. |
| `bun run timing:aa` | Run a single six-per-side base diagnostic. Noise blocks the diagnostic and cannot fail the change. |
| `bun run timing:canary` | Compare against a disposable build with an 8 ms JS busy wait before each press update. Require an actual FAIL and inspect the source metric. A blocked run supplies no detection proof. |
| `bun run timing:nightly` | Measure origin/main for 20 clean rounds. Use `--serial USB_SERIAL` for the explicit physical-low-end phone. The default is the low-end emulator until the owner connects the phone. |
| `bun run timing:suite` | Run the four live checks in order, sharing only immutable APKs built in that invocation. |
| `bun run timing:power` | Enforce both detection-power targets against the measured Studio noise distribution. |

The runner builds release APKs from archived revisions with the same measurement
fixture and profiling renderer. Dependency changes require a matching
preinstalled tree. Each round checks installed bytes, the boot ID, animation
scales, two warm presses and two warm swipes, the count after 12 measured presses,
and 12 alternating swipes. It retains frame snapshots, gesture logs, first-use
timings and host samples. Replay follows the same sequence including every
tagged retry, verifies the evidence against the pinned probes and current Git
revisions, and rejects reused traces, substituted APKs and unreleased workers.
The historical three-trial reader and its mutation tests cover archived evidence.
Only fresh interleaved Android evidence qualifies a PR. Browser performance
measurements retain their own admission and replay rules.

### Admission and decisions

The measured emulator has two cores and its own AVD. The runner waits for
other emulators from the same SDK, checks both ADB inventories and both sockets,
and validates the unique AVD name and serial before use and shutdown. Other
users' devices may remain online. The runner rejects a concurrent build in this
worktree. Every round samples CPU and load at both ends and every two seconds
during capture. A load per core above 0.85 or another process above 400% CPU
tags the round. Keep the trace, wait five seconds and repeat that exact slot.
Missing samples or a gap over 15 seconds invalidate the evidence.

Before comparing builds, run six rounds per side of the base in ABBA order.
For every time metric, require a 95% interval at most 0.06 wide and a point
estimate within 0.03 of 1. For miss fractions the corresponding limits are six
and three percentage points around zero, which also works with zero misses.
Counters must agree on A/A. A noisy admission costs five minutes before retry.
The 20-minute wait budget includes spike retries and their measurement time.

For each press the production profiling renderer reports React commits and
the fixture counts JS-requested Fabric layout passes at the synchronous
`completeRoot` call. Count each request even when the Android mount batch is
coalesced. Exclude UI-thread animation transactions. Compare matching interactions
exactly. An increase in either counter fails, even when all timings pass.
Report every decrease. The `counterApprovals` ledger in
`code/test-app/perf/low-end-budget.json` requires an owner, reason, base,
candidate, counter and exact before/after counts. Record the measured candidate
SHA in a follow-up commit touching only the budget. No implicit slack applies.
Press latency measures release to the committed frame containing the new label.
Scrolling uses the oldest batched input to frame commit. The canary adds about
6–7% of the 117–138 ms press presentation p95 observed in pilot runs.

For each journey compare the median of per-round p95 frame times and the
median of per-round p95 input-to-commit times by candidate/base ratio. Compare
median deadline miss fractions by candidate minus base in percentage points.
The tolerances in `scripts/native-timing/config.ts` are 1.05 and +1 point.
Bootstrap the adjacent AB and BA pairs together to preserve short-term drift.
Admission enumerates all 6⁶ resamples. PR looks use 16,384 deterministic paired
resamples. Report nominal 95% intervals alongside the wider decision intervals.
Bonferroni divides a 1% family error budget among six metrics, six looks and
two attempts. The small-sample bootstrap still needs empirical validation.

FAIL when a decision interval lies wholly above tolerance. PASS requires
every upper endpoint at or below tolerance and no unapproved counter increase.
Otherwise, recompute at 12, 18, 24, 30, 36 and 40 rounds per side. At the cap,
report “noisy host”, wait ten minutes and retry once with fresh admission
and samples. Remaining uncertainty is blocked-by-noise. It never qualifies
a merge or attributes a regression to the change.

### Nightly limits and attribution

The nightly command writes one JSON line per measured run to `nightly.jsonl`.
It records revision, device profile, fingerprint, medians, any breached limits
and the evidence path. A new phone or OS fingerprint requires its own
calibration. Until then the command records an uncalibrated result and proposes
limits for review. Use `--history path` for a separate series. A proposed
budget retains the main revision, APK identity, device fingerprint, raw evidence
digest and all 20 round summaries. After copying the proposed budget, verify it
against retained evidence with
`bun ci/probes/native-timing.gate.ts --check-reference <nightly-directory>`
before committing it. Loose absolute ceilings use the measured median times
1.25 for milliseconds and the measured miss fraction plus 0.03. Recompute
every limit offline and reject limit increases. A breach triggers bisection on
the first-parent main history from the last good to the first bad run for that
hardware. Confirm the bad endpoint, then compare each midpoint to the known
good build using the same A/B protocol. Report missing history, a failure to
reproduce, or noise explicitly. Never assign a culprit from an uncertain look.

### Detection-power bar

The targets are **under 1% false FAILs on unchanged builds** and **at least
95% FAILs attributable to a true 5% slowdown**. The historical test resamples whole
rounds from all six Studio observations on 2026-12-27, including the 35.330640
ms outlier. It compares unchanged draws and a 1.05 multiplier on press p95
input-to-commit across 500 seeded experiments. The historical admission count
models one A/A batch and is reported separately from the raw classifier.

The second study uses the 20 main rounds from the current calibration. It
resamples circular blocks of four consecutive rounds, runs the full protocol
including admission and retries, and reuses the same draws for each unchanged
and slowed pair. Counters are held constant to isolate timing. This keeps the
new press measurement separate from the historical input samples. Both studies
are simulations of the measured noise, not independent sessions on 500 hosts.
Count a detection only when the slow press metric itself fails. A refusal,
an unrelated failure or an inconclusive result earns no credit.

The targets and verdict rule conflict at exactly 5%. A valid 95% interval
can have its lower endpoint above the true effect at most 5% of the time
(2.5% for equal tails). At 1.05 that event is precisely the required timing
FAIL. Even perfectly constant measurements at 1.05 pass the inclusive rule.
The strict power test therefore remains a separate, failing qualification
check. A 95% power claim requires agreement on an effect **above** tolerance
or a different decision boundary, followed by new measurements.
