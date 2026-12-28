# ThestralUI agent skills

Agent skills for [ThestralUI](https://github.com/roopism/thestralUI), the universal React UI framework.
They install into editors and coding assistants supported by the
[`skills`](https://github.com/vercel-labs/skills) CLI.

| Skill | What it covers |
| --- | --- |
| `thestralui` | Authoring: `styled()`, variants, flat values, tokens and themes, components, animations, compiler behavior |
| `thestralui-upgrade-v3` | Migrating an app from v2 (or v1) to v3: the flat-values codemod, the `$` sigil removal, and every breaking change the codemod cannot do |
| `thestralui-v6-config` | The v6 theme family: light/dark, accent, brand, inverse, levels, active, the `background-active` key, and recipe-tree authoring |

## Install

All skills, from the v3 branch:

```bash
npx skills add https://github.com/roopism/thestralUI
```

One of them:

```bash
npx skills add https://github.com/roopism/thestralUI
```

Drop the `/tree/v3-beta` segment to install from `main`, which is v2.

## Project-specific config

The skills describe ThestralUI itself. For your app's own tokens, themes and
components, generate a companion file and the skills will read it:

```bash
npx thestralui generate-prompt
```

That writes `thestralui-prompt.md` from your real config.

## Resources

- [Docs](https://github.com/roopism/thestralUI)
- [Upgrade guide](https://github.com/roopism/thestralUI)
- [Discord](https://discord.gg/thestralui)
