# Compiler analyzer fixtures

This private workspace exercises the published `@thestralui/compiler/core` graph with
host-resolved modules. The fixtures cover JSX, automatic runtime calls, `createElement`,
cross-package bindings, static spreads, source ranges, source maps and invalidation.

Run `bun test tests/projects.test.ts` for fixture and worker checks. Run
`bun run evidence` to measure the current Yuku adapter. The checked-in
[comparison](evidence/results.json) records the original two-candidate decision.
The [measurement protocol](evidence/README.md) describes the workloads.
