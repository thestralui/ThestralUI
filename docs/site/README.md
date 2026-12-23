# ThestralUI documentation

From the repository root, run `bun install` and `bun run docs:dev`. Open
<http://127.0.0.1:19650>. Set `PORT` to choose another port from 19650 through
19699. Edits rebuild the site. Refresh the browser to see them.

`bun run docs:build` writes static files to `docs/site/dist` and checks the
rendered internal links, including fragments and local assets. Serve that
directory from the root of a static host with directory indexes enabled.

Guide and API pages come from `docs/reference`. Each component contract in
`docs/components` or `docs/components/private` requires an original
`examples/<family>.tsx`. A private example can import its own
`@thestralui/<family>` workspace package. Export a
default example function and the strings `summary`, `variants`, and
`accessibility`. The site displays the same source it runs under the v6
provider. The prop tables in `docs/components/api` come from the repository's
packed declaration generator and are checked by `bun run gates api-public-contracts-families`.

The catalog also reads contracts and packed prop tables from
`docs/components/private`. An example for a private family can import its
scoped package when the site declares that package as a workspace dependency.

Run the focused build checks with `bun test docs/site/site.test.ts`. For a
headless browser pass, install the workspace Chromium build with
`bunx playwright install chromium` and run `bun run --cwd docs/site test:browser`.
The suite starts and stops its own server on port 19651. Set `PORT` to choose
another port from 19650 through 19699. On a self-hosted runner, an inherited
`PORT` outside that range leaves the suite on its default port.
