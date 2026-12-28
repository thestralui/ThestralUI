# `create-thestralui`

Create a standalone project from either starter.

| Template | Project | Development command |
| --- | --- | --- |
| `remix` | React Router with Vite | `bun run dev` |
| `expo-next` | Expo for iOS, Android, and web, plus Next.js App Router SSR and a shared ThestralUI package | `bun run dev:expo` or `bun run dev:next` |

The CLI and the starters' ThestralUI packages use the private `@thestralui` scope. Third-party dependencies use the app's default registry.

Copy the [client template](./npmrc) to `.npmrc` in the directory where you will run npm. Set `NODE_AUTH_TOKEN` to a GitHub personal access token (classic) with `read:packages` and package read access. The starter also requires Git read access to `thestralui/ThestralUI`.

After the first release, run:

```sh
npm exec --package=@thestralui/create-thestralui -- create-thestralui my-app --template expo-next
```

From a ThestralUI checkout, you can also run:

```sh
bun run create my-app --template expo-next --skip-install
```

With the CLI installed, use `create-thestralui my-app --template expo-next --skip-install`. Omitting the project name or template opens the corresponding prompt.

`--skip-install` writes the project and defers dependency installation. The generated `.npmrc` reads the same token from the environment. The manifests install `@thestralui/thestralui` under the import name `thestralui`. With the token set, run `bun install` in the generated project. For the Expo and Next starter, see [setup, build, and smoke tests](../../starters/monorepos/expo-next/README.md).

The released CLI copies the selected starter from its source commit at `https://github.com/thestralui/ThestralUI.git` and pins its ThestralUI dependencies to that release. The checkout CLI defaults to `main`. Set `THESTRALUI_STARTER_SOURCE` to an alternative Git URL or local repository path and `THESTRALUI_STARTER_REF` to a branch, tag, or commit.

An alternative source needs the starter files, referenced workspace manifests, and any native patches at the same paths. The CLI reads library versions from that ref and preserves links between the generated project's workspaces.

## Contributing

Run `bun run test` in `code/core/create-thestralui` to build the CLI and exercise it against a temporary local Git repository. Run `bun run test:expo-next` for the standalone production build and browser smoke. This suite installs packed workspace libraries plus public dependencies and needs the pinned Playwright Chromium headless shell.
