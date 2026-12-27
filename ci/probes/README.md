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
