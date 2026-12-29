# ThestralUI component registry

The registry copies each default skin from `packages/ui/src/components`. A
manifest identifies the installed filename, the source file and the metadata
that imports cannot express, such as required theme tokens. Keep each
`*.manifest.ts` beside its `*.skin.tsx` file. Surface and facets share a
folder. The shared schema is `packages/ui/src/components/registry-manifest.ts`.

For example, `actions/button/button.manifest.ts` identifies `Button` and
`./button.skin.tsx`. Its registry key is `button`. Installing it writes
`components/thestralui/Button.tsx` and its shared sizing hook. All 22 skins
have package subpaths. The two support items, `compactTarget` and
`useControlSize`, have manifests pointing to their authored TypeScript files
and stay private to the npm package.

## How copying works

1. `devtools/registry/manifests.ts` discovers manifests recursively. It rejects
   duplicate identities and sources.
2. `devtools/registry/copy.ts` rewrites internal imports to published routes.
   Primitive imports use `thestralui/unstyled`. Styling and native helpers use
   their current package exports until the umbrella provides those routes.
   Installed siblings use relative paths. Select includes the small text size
   table directly. An unresolved import fails generation.
3. `devtools/registry/emit.ts` derives the npm and registry dependencies from
   the resulting imports, adds component states and validates the generated
   catalog. The index lives in `repo/release/registry/json/registry.json` and
   each installable payload lives in `json/r/<name>.json`.
4. The blank web and Expo apps keep the exact install output. The drift check
   also reports differences in the site and canary copies after adjusting
   their styled component display names. The generator writes only the two
   blank apps.

## Commands

From the repository root, run `bun run registry` to regenerate the payloads
and the blank apps after changing a skin.

```sh
bun run registry:test
bun run registry:check
bun run registry:validate
bun run registry:drift --only-authorized --strict
```

To install one item or the full catalog into a consumer, run

```sh
bun repo/release/registry-install.ts button <app-dir>
bun repo/release/registry-install.ts --all <app-dir>
```

Run `bun run install:all` and `bun run typecheck` inside each of
`tests/registry/blank-web` and `tests/registry/blank-expo`. The web
`bun run smoke` command builds the production app and presses the installed
Button in a browser. In the Expo fixture, `bun run smoke` exercises a native
press and `bun run build:app` exports an iOS bundle.
