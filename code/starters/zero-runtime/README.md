# Zero-runtime starter

A contract-compliant zero-runtime ThestralUI app, built through Vite, Next
(webpack) and Metro web from one source tree. It is the app the end-to-end size
gate measures, and it is meant to be copied.

## What "contract-compliant" means here

`src/Dashboard.tsx` and `src/Screen.tsx` follow the seven authoring rules:
literal components, build-time style values, statically enumerable theme names,
a static CSS transition, no prop spread, no provider, and no JavaScript read of
design state. The one piece that needs a runtime, a modal sheet with a portal
and measurement, lives in `src/islands/DetailsIsland.tsx` and is built as its
own full-runtime entry.

`thestralui.config.ts` narrows the config to two themes and five color tokens.
That narrowing is the CSS-size lever the mode gives an app: the v6 default pack
ships 128 themes and 306 color tokens, and theme CSS is what a zero-runtime
build transfers instead of JavaScript.

The island imports the sheet parts it renders by name. Its CSS driver in
`animations.ts` uses the standard animated-number hooks and computes the
sheet's CSS easing and spring physics from the same `quick` preset. The
dashboard resolves its `medium` transition at build time. If you need to
parse arbitrary transition expressions in the browser, use the general
`@thestralui/config/animations-css` driver.

The Metro production build collects the island's named ThestralUI imports
and prebundles those dependencies as shared ES modules. Metro still owns
the app transformation, React handoff and stylesheet.

## Measuring it

```sh
bun run measure
```

Builds each integration twice, once with no declared island and once with one,
and writes `receipts.json`. Every figure is gzip level 9 over the emitted
files, so the three integrations are measured the same way. The script exits
non-zero if any tier fails to build, ships a forbidden ThestralUI module, or
reports a compiler violation. It also compares every gzip figure with the
committed `size-baseline.json` and fails when a figure exceeds its byte
threshold.

The same build inspects emitted JavaScript content. The strict page may retain
no style processor or tooling parser. A full-runtime island keeps the inline
style processor, but its compiled CSS artifact must remove atomic CSS identity
generation, stylesheet insertion, runtime theme CSS generation, and the
tooling-only `parseValue` parser.

Gzip bytes depend on the zlib bundled with Node. The measurement script reads
the repository's `.node-version` and refuses to check or update the baseline
under another Node version. The baseline records the Node version and gzip
settings that produced it.

When an intentional size change should become the new expectation, regenerate
the baseline explicitly and commit its diff:

```sh
bun run measure:update-baseline
```

```sh
bun run test
```

Runs the same Playwright spec against all three builds: first paint from the
generated stylesheet, the static CSS transition, theme switching, and the
island mounting on demand.

## Measured on macOS arm64 with Node 24.22.3, 2026-12-26

JavaScript is the gzip of every script the page loads. On Next that includes
Next's own framework, main, webpack-runtime and polyfill chunks, which is why
its figure is not comparable to the other two; it is comparable to another Next
app. CSS is the one generated artifact. The island is a separate download that
only a user interaction pulls, so it is never folded into the page figure.

| Integration | Tier | Modules | ThestralUI modules | Forbidden | Violations | JS gzip | CSS gzip | Island JS gzip |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vite | base | 16 | 0 | 0 | 0 | 68,416 | 3,634 | - |
| Vite | islands | 17 | 0 | 0 | 0 | 69,351 | 3,657 | 77,233 |
| Next webpack | base | 135 | 0 | 0 | 0 | 150,987 | 3,534 | - |
| Next webpack | islands | 138 | 0 | 0 | 0 | 152,003 | 3,557 | 77,655 |
| Metro web | base | 13 | 0 | 0 | 0 | 70,420 | 3,534 | - |
| Metro web | islands | 14 | 0 | 0 | 0 | 71,216 | 3,557 | 81,887 |

Zero ThestralUI modules in every graph: the page's JavaScript is React, the
renderer, and this app.

## Known rough edges

- A `transition` written inside a `styled()` definition emits no transition CSS
  and reports no violation. Author it at the call site, as `Dashboard.tsx`
  does.
