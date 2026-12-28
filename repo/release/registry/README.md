# ThestralUI registry (DRY, shadcn-compatible)

A shadcn-compatible copy-paste registry generated **from** the styled skin
source — the single source of truth. The styled components live in `thestralui`
(the unstyled `@thestralui/ui` primitive + ONE default skin definition). "The
copy-paste thing should be the same thing": a registry item IS that styled
component source, and every downstream copy is mechanically checked against it.
Nothing is hand-duplicated.

## The pipeline

```
<skin source>/Button.tsx          ← single source of truth (unstyled + skin)
<skin source>/Button.manifest.ts   ← co-located, NON-derivable bits only
        │
        ▼  repo/release/generate-registry.ts
repo/release/registry/json/registry.json        ← shadcn registry index
repo/release/registry/json/r/button.json        ← shadcn registry-item (the copy-paste payload)
        │
        ├─▶ downstream copies (site, canary) — drift-checked
        └─▶ blank web + blank Expo apps — installed, built, interacted with in CI
```

The skins in `code/ui/thestralui/src/components` pair each `.tsx` component
with a manifest. A shared `.ts` module needs its own `registry:lib` or
`registry:hook` manifest to be installable. For example, installing Button
also installs its sibling `useControlSize` hook. These helpers stay private
to the npm package. The generator rejects relative imports outside this
directory and imports of files without a manifest.

Everything the generator can derive from the skin, it derives:

| Field                     | Source                                            |
| ------------------------- | ------------------------------------------------- |
| file content              | the skin `.tsx`, verbatim (only `name:` reprefixed) |
| `name`, `title`           | the skin filename                                 |
| `dependencies` (npm)      | the skin's imports (external packages)            |
| `registryDependencies`    | imports of sibling skins or registered helpers      |
| `description`, `categories` | the co-located manifest                         |
| `native` / token / theme assumptions | the co-located manifest                |

The manifest (`SkinManifest` in `repo/release/lib/registry/types.ts`) holds only what a
static scan cannot see. Listing an npm dep there that the imports already reveal
would break the DRY bar.

## The one legitimate variation: `name:`

A styled component's `name:` string is its identity (used for debugging and
compiler extraction). It is the ONLY thing that legitimately differs between the
skin, the shipped registry copy, and each downstream copy. The generator
reprefixes it; everything else is byte-identical. That is what makes the drift
check exact: any other difference is drift.

- skin → shipped registry copy: prefix stripped (`ButtonFrame`).
- skin → site copy: `SiteButtonFrame`; canary: `CanaryButtonFrame`.

## Commands

```bash
bun run registry:build       # generate registry.json + r/*.json
bun run registry:check       # fail if the checked-in artifacts are stale (CI)
bun run registry:validate    # shadcn-schema-validate the generated registry
bun run registry:drift       # report which downstream copies drift from the skin source
bun run registry:write-consumers  # write generated copies into write-authorized consumers

# drift, strict, only the generator-owned blank apps (CI gate):
bun ./repo/release/generate-registry.ts drift --only-authorized --strict
```

## Registry integrity checks

1. **generate** — artifacts up to date + shadcn-valid + blank-app copies match the skin source.
2. **web** — build the packages the app needs, install the item into
   `tests/registry/blank-web`, prove the install output equals the committed copy,
   `vite build`, then a Playwright click smoke (the Button's `onPress` drives a
   counter).
3. **expo** — same install proof, a react-test-renderer press smoke under native
   resolution, then `expo export` (a real Metro/Hermes bundle).

## The skin source

The generator targets the real styled source at
`code/ui/thestralui/src/components` (`skinSourceRoot` in
`repo/release/lib/registry/config.ts`). After changing a skin, run
`bun run registry:build && bun run registry:write-consumers` to refresh the
generated artifacts and the generator-owned blank-app copies.

## Layout

```text
repo/release/
  generate-registry.ts   build, check, validate, drift and write-consumers
  registry-install.ts    shadcn-compatible installer used by CI
  lib/registry/          generator internals
  registry/schema/       vendored shadcn registry and item schemas
  registry/json/         generated index and item payloads
tests/registry/
  blank-web/             Vite install and browser smoke tests
  blank-expo/            Expo install and native smoke tests
```
