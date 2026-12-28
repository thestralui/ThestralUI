# ThestralUI skills

Each directory contains a `SKILL.md` and any references it uses. Install the
whole directory for the skill you need so the relative links keep working.

| Skill | When to use it |
| --- | --- |
| [thestralui](./thestralui/SKILL.md) | Write components, styled variants, conditional values, themes and animations. |
| [thestralui-upgrade-v3](./thestralui-upgrade-v3/SKILL.md) | Migrate an app to v3 and review the flat-values codemod report. |
| [thestralui-v6-config](./thestralui-v6-config/SKILL.md) | Choose themes, style selected states and build a custom palette. |

For example, from a checkout, use the [skills CLI](https://github.com/vercel-labs/skills)
to install the component authoring skill.

```sh
npx skills add ./docs/skills/thestralui
```

## Project configuration

Run `npx thestralui generate-prompt` in your app to write
`thestralui-prompt.md` with the project's tokens, media queries, themes and
components. Read it alongside the skill.

See the [v3 migration guide](../reference/guides/how-to-upgrade.mdx) and
[theme builder guide](../reference/guides/theme-builder.mdx) for worked examples.
