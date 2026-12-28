# ThestralUI documentation

From the repository root, run `bun install` and `bun run docs:dev`. Open
<http://127.0.0.1:19650>. Set `PORT` to choose another port from 19650 through
19699. Edits rebuild the site. Refresh the browser to see them.

`bun run docs:build` writes static files to `apps/docs-site/dist` and checks the
rendered internal links, including fragments and local assets. Serve that
directory from the root of a static host with directory indexes enabled.

Guide and API pages come from `docs/reference`. Each component family has a
`contract.md` and a `props.generated.md` under `docs/components/public/<id>` or
`docs/components/private/<id>`. Shared tables live under `docs/components/shared`.
The packed declaration generator produces the public tables. Run
`bun run gates api-public-contracts-families` to check them.

Provide an original `examples/<id>.tsx` for each catalog contract. Export a
default example function and the strings `summary`, `variants`, and
`accessibility`. The site displays the same source it runs under the v6
provider. A private example can import its own `@thestralui/<id>` package
when the site declares that workspace dependency. Some private examples
mount directly on their reference pages.

Run the focused build checks with `bun test apps/docs-site/site.test.ts`. For a
headless browser pass, install the workspace Chromium build with
`bunx playwright install chromium` and run `bun run --cwd apps/docs-site test:browser`.
The suite starts and stops its own server on port 19651. Set `PORT` to choose
another port from 19650 through 19699. On a self-hosted runner, an inherited
`PORT` outside that range leaves the suite on its default port.

## Documenting inherited props

Use a top-level literal `PropsTable` for each component or part. Put the export name in
the heading, or set `component="Image"` on a table under a descriptive heading.
Multiple sections for the same export share coverage and duplicate checks.

```mdx
### VisuallyHidden

<PropsTable
  inherits="style view text accessibility events"
  data={[
    {
      name: 'preserveDimensions',
      type: 'FlatStyleValue<boolean>',
      description: 'Keep the hidden content’s width and height in the layout.',
    },
    {
      name: 'visible',
      type: 'FlatStyleValue<boolean>',
      description: 'Show the content visually too.',
    },
  ]}
/>
```

The space-separated keys in `inherits` link to sections of the shared
[reference](../../docs/reference/core/inherited-props.mdx). The keys and labels live
in `docs/prop-groups.ts`. The packed API probe generates the member list from
TypeScript declarations. Regenerate it and the catalog tables from the root
with `bun repo/ci/probes/api-public-contracts-families.gate.ts --write-api`.

Document overrides inline even when they share a host prop's name. Use the
declared alias where available. For a large structural type, an indexed access
such as `GetProps<typeof Button>['icon']` keeps the exact type short. Use
`default` for a fixed value. The gate checks the packed `@default` or
`@defaultValue` tag first. For an unannotated default, verify it in the
implementation and record it in `docs/components/prop-defaults.json`.
Explain platform-dependent defaults in the description.
