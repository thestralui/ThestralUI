# ThestralUI — agent operating contract

Keep durable, repository-wide guidance in this file.

## Finish what you start, then merge it back

The most common failure here is stopping early: a fix left on a branch, a
migration written but never applied, a "critical, will do next" item dropped.
Don't do that. If you were asked to do something, it is not done until:

- it is committed, pushed, validated, and **merged back to `main`** (or a PR is
  opened and driven to merge) — "I left it on a branch" / "I prepared the SQL"
  is not done; feature release PRs wait for owner review before merging;
- it is **validated at the layer it changes**: typecheck/build for code, a real
  request or Playwright run for site behavior, an applied-and-verified query for
  a DB/RLS change. "Should work" is not validation;
- for security/payments work especially, the loop is closed end to end — a
  documented finding with no shipped, deployed fix counts as no fix.

Keep going until the requested outcome is real. Continuing beats reporting. The
only hard stops are the externally-irreversible ones — publishing/releasing to
npm, force-pushing, rotating credentials, or changing prod infra (Cloudflare,
DNS, Railway settings): pause and confirm for those, and hand them back with the
exact steps when they block you. Everything else, finish it.

## Worktrees: create in one place, leave none behind

Worktrees pile up. Measured 2026-09-01: the fleet held about 470 linked
worktrees across five machines, most abandoned with no live session and nothing
unpushed. Rules:

- Create worktrees only under `~/.worktrees/thestralui-<slug>`, from a freshly
  fetched base branch. Never in `/tmp`, a scratchpad, or inside the repo.
- The session that creates a worktree owns it. When the task ends (merged,
  handed off, or abandoned) either `git worktree remove <path>` from the primary
  checkout, or leave it clean with every commit pushed to its branch, and say
  which in your final report.
- Uncommitted work in a worktree at session end is lost work. Commit it to the
  branch and push, as a `wip:` commit if unfinished, before you stop.
- A long task in the shared checkout that will not be committable for hours
  belongs in a worktree so a co-tenant push cannot publish it half done.
- Managers prune without asking: any worktree with no live owner, a clean tree,
  and a HEAD reachable from `origin` is removed. `tm drift` is the audit.

## Verify the change before calling it done

From the repository root, run one command against the change you intend to ship.

```sh
bun run verify
```

It builds, lints, checks and typechecks the repository, then runs the tests of
every package the change can affect. Turborepo skips tests that already passed
with the same inputs. Changed native test files run on an iPhone simulator.
Changes to their helpers, config or iOS source run the whole iPhone suite.
Android source runs the harness build and Glass instrumentation on a booted
emulator selected with `ANDROID_SERIAL`. Shared phone source runs both checks.
`bun run verify --plan` prints the commands without running them.

Run it again after every change to the commit, including a rebase. Use a clean
checkout so unrelated edits cannot affect the results.

The full suite on every browser and both phones runs nightly and before a
release. It does not block a merge. Fix a nightly failure the next day. A
release needs a full pass on its exact commit.

---

Please read ./CONTRIBUTING.md as well

Note you need to re-build packages (`bun run build` in the package directory) as you change them, unless you or someone is running a `bun run watch` at root.

FOR LONG RUNNNING DEBUGGING run `bun run watch` in the background its faster and rebuilds all packages.

keep commits to one line, add a trailing "Fixes #" if associated with a GH issue, and start with a convential commit style - UNLESS its a change that shouldn't go into the changelog, in those cases you can do things like `docs: ` or `site: `.

# ThestralUI Testing Guide

## Running Tests

### Web and native integration tests

The private Expo app in `apps/harness` hosts library regression fixtures. Run these commands in that directory.

```sh
bun run test:web:setup
bun run test:web
```

Playwright starts the test server on port 9000. To inspect a fixture separately, run `bun run start:web` and open `http://localhost:7979/?test=SelectFocusScopeCase`.

```sh
bun run test:web:driver tests/web/PopoverFocusScope.test.tsx --project=default
bun run test:web:driver --project=animated-css
bun run detox:run:ios
bun run detox:run:android
bun run test:native:maestro
```

The full web run exercises behavior in Chromium, Firefox and WebKit, the WebKit scroll-restoration suite, and the CSS, Reanimated and Motion projects. Case modules live in `apps/harness/src/usecases`.

### Test Structure

Tests are located in `tests/web/` and follow these naming conventions:

- `ComponentName.test.tsx` - Standard tests that run ONCE with the default animation driver
- `ComponentName.animated.test.tsx` - Animation-dependent tests that run with all web animation drivers (css, reanimated, motion)

This separation significantly speeds up the test suite since most tests don't need to run three times across all web animation drivers. Only use `.animated.test.tsx` for tests that specifically verify animation behavior across different drivers.

### Writing Tests

When writing tests for focus behavior or component interactions:

1. Use appropriate wait times for animations and focus changes
2. Be aware that `trapFocus` behavior depends on the component's open state
3. Test both trapped and non-trapped focus scenarios
4. Consider browser focus behavior when `trapFocus` is false

### Common Issues

- If tests fail due to timing, add appropriate `waitForTimeout` calls
- For focus tests, ensure elements are visible before testing focus state
- When testing popover/dialog components, wait for animations to complete

## Commit Message Conventions

- Use `site:` prefix (not `fix(site):`) for apps/docs-site changes since they don't go in the changelog
- Use `ci:` prefix (not `fix(ci):`) for CI/workflow changes since they don't go in the changelog
- Keep commit messages to a single line

## iOS Development

See [docs/reference/guides/using-ios.md](./docs/reference/guides/using-ios.md) for iOS native development and Detox testing tips.

## apps/docs-site

The site is a static build on the thestralui-dev Cloudflare worker.
It has no server routes.

## Fast upstream releases

- Keep unreleased features together on one release branch and in one minor release PR. Test branch canaries and downstream consumers, prepare the minor version in that PR, and wait for owner review before merging and explicitly publishing the batch.
- Publishing to the private `@thestralui` scope on GitHub Packages requires an owner-confirmed manual release. Use patches only for reviewed bug fixes with no unreleased features.
- Dependency and documentation maintenance need no library release when published runtime bytes are unchanged.
- Run `bun release --into ~/<downstream>` in an isolated worktree to build the installed package family and replace downstream `node_modules` immediately. No commit, push, publish, CI, or tests are required. Use `--skip-build` only for outputs already built from your current source.
- Obtain owner confirmation before publishing a canary. Record the version and exact commit. A signed CI verdict never authorizes publication.
- Use any canary, including your own, without waiting for an official beta. Pin the printed version because the shared `canary` tag moves. Record the source branch.
- Verify content by packing the exact scoped version from GitHub Packages and inspecting changed dist or source files and `releaseSourceCommit` in its manifest.
- State the validation actually performed in each commit message body. Write `Validation: none` when no checks were run. Do not imply a canary has passed tests.
