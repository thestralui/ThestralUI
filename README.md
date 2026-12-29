# ThestralUI

ThestralUI provides shared styles and components for React and React Native.
Start with the UI kit or use the style library to build your own components.

- `thestralui` includes the UI kit, base views and `styled()`.
- `thestralui/styling` provides the styling primitives.
- `@thestralui/compiler` powers the optional compiler. It extracts atomic CSS on
  the web and hoists static styles on native.

## Start a project

Follow the [installation guide](./docs/reference/intro/installation.mdx) to
configure GitHub Packages, install the private packages and mount the provider.
The [starter guide](./docs/reference/guides/create-thestralui-app.mdx) covers
both the Expo and Next.js monorepo and the standalone Remix app.

## Explore the library

- [Introduction and examples](./docs/reference/intro/introduction.mdx)
- [Style props](./docs/reference/core/style-props.mdx)
- [Component contracts](./docs/components/public/)
- [Performance measurements](./docs/reference/intro/benchmarks.mdx)
- [Editor skills](./docs/skills/README.md)

## Contribute

See the [contributing guide](./CONTRIBUTING.md) for setup and tests.
Edit reference pages in [docs/reference](./docs/reference/) and preview them
with `bun run docs:dev`. Report vulnerabilities through the
[security policy](./SECURITY.md).

For an existing application, follow the [package migration guide](./docs/reference/guides/migrating-packages.mdx).
