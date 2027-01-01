# Contributing to ThestralUI

Use the Node version in [`.node-version`](./.node-version) and the Bun version
in [`mise.toml`](./mise.toml). From a checkout, run the following commands.

```sh
bun install --frozen-lockfile
bun run build
```

On a fresh checkout, the install hook builds the JavaScript packages.
The full build also checks the site and generates package declarations.
Web and native builds go to each package's `dist/`, with declarations in `types/`.

## Local development

| Task | Command from the repository root |
| --- | --- |
| Rebuild JavaScript and types as you edit | `bun run watch` |
| Preview the [documentation](./docs/reference/) | `bun run docs:dev` |
| Run the harness in a browser | `bun run test-app:web` |
| Build and run the harness on Android | `bun run test-app:build:android` |
| Build and run the harness on iOS | `bun run test-app:build:ios` |
| Start Metro for an installed development build | `bun run test-app` |

To try changes in a downstream project, use `bun release --into /path/to/app`
from an isolated checkout. This builds the installed package family and
replaces the local packages under the app's `node_modules`.

## Testing

### Rebuild before package tests

Test files often run from source while their workspace dependencies resolve
through built package exports. Native core tests also alias `thestralui/styling` to
the built `@thestralui/test-native/styling` entry. After changing a package, run
`bun run build` in that package before trusting a dependent suite, or keep
`bun run watch` running at the repository root while you work. Otherwise the
test can exercise stale `dist` output instead of the source you just changed.

### Component styles in one pass

The component runtime traverses each authored prop, style object, variant
result, and style string once. By the end of that forward pass it has resolved
animation and lifecycle state, variants, tokens, conditions, precedence, and
output. Do not pre-scan a prop or string and parse it again later. Do not hide a
second traversal in a helper, visitor, `.map`, or `.split`. Do not add a cache
whose job is to make a redundant component parse cheaper. Prevent the redundant
parse upstream.

Tooling may build parsed objects outside the component runtime. Inside a
component, the shared grammar exposes scalar transitions that the component's
one character loop drives. Add new grammar facts to that transition state
instead of adding another local scanner.

There is one narrow exception. When the runtime invokes user code, it may
re-derive the condition state that cannot safely cross that call. This applies
to functional variants, getters, proxy traps, and authored coercion, and only
to the condition active at that boundary. The canonical condition identity is
a string, while reentrant frame scratch is numeric. Keeping that string in a
module slot would let a nested component corrupt the outer pass. Preserve
numeric source offsets across the call and re-derive the condition afterward.

This exception does not permit rescanning the declaration, revisiting another
prop, or re-deriving a condition at an ordinary internal boundary. It exists
because a string cannot live in the numeric reentrant arena, not because a
second parse is convenient.

### Playwright

Install the browser binaries before the first run.

```bash
cd apps/harness
bun run test:web:setup   # install Chromium, Firefox and WebKit
bun run test:web         # start the test server on port 9000 and run all web projects
```

To inspect one fixture, run `bun run start:web` from the app and open
`http://localhost:7979/?test=SelectFocusScopeCase`.

### Native integration tests

The [iOS guide](./docs/reference/guides/using-ios.md) covers Detox setup,
simulator selection and Metro logs. The suites live in [tests/web](./tests/web/),
[tests/e2e/native](./tests/e2e/native/) and
[tests/e2e/maestro/harness/flows](./tests/e2e/maestro/harness/flows/).

The Expo Go companion exercises shadow tokens, sheet opening and toast dismissal. With Expo Go installed in an iOS simulator, run `bun run --cwd apps/expo-go test:native:maestro`. The runner starts Metro on port 9034.

### Package tests and repository checks

Core regression tests live in [core-test](./tests/core/).
Compiler and CSS generation tests live in [static-tests](./tests/compiler/static/).

Before you open a pull request, run `bun run verify` from the root. It runs the
commands below, limited to the tests your change can affect. For edits under
`tests/e2e/native/`, it runs just the changed `*.test.ts` files on an iPhone
simulator, or the full iPhone suite if a helper or config changed. iOS source
also runs the full suite. For Android source, start an Android emulator and set
`ANDROID_SERIAL` to its serial from `adb devices`. The check builds and installs
the harness and the expo-modules test APK, then runs Glass instrumentation.
Shared phone source (including `.native.` files and the style engine's C++)
runs both platforms' checks. If every changed file is phone-only, the browser
suites are skipped and affected package tests still run.

```sh
bun run build
bun run lint
bun run check
bun run typecheck
bun run test
```

Use `bun run format` to format files or `bun run lint:fix` to apply lint fixes
as well. Review the diff before committing.
