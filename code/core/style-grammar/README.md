# `@thestralui/style-grammar`

The shared style value parser and intermediate representation live in
`packages/core/src/style`. The Tailwind classifier, vocabulary and modifier
spellings live in `packages/integrations/styling/tailwind/src`. Run
`bun run prepare:sources` at the root to project them into this package.

## The one scanner

Follow the [one-pass rule](../../../CONTRIBUTING.md#component-styles-in-one-pass).
`packages/core/src/style/parse/scanFlatValue.ts` gives each handler index ranges
in one left-to-right pass without allocating slices. Reuse the parsed
representation and add a structural predicate when a consumer needs more
information.

## The Rust LSP's tables are generated from here

`devtools/editor/lsp/crates/thestralui-grammar` is an editor transport for this grammar and
never a second owner of what a modifier means, so its modifier tables and its
conformance vectors are generated:

```sh
bun run generate:rust   # write src/generated.rs and tests/vectors.json
bun run check:rust      # fail if what is on disk differs
```

Run `bun run check:rust` here and `cargo test --workspace` in `devtools/editor/lsp`. When
you change a modifier name, an alias, a platform, or anything the parser
decides, regenerate and commit both files with the change.
