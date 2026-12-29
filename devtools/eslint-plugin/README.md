# `@thestralui/eslint-plugin`

ESLint diagnostics for ThestralUI's flat style values. The rule delegates value
parsing, configured candidate validation, and v6 built-in names to
`@thestralui/style-grammar`.

```ts
// eslint.config.ts
import thestralui from '@thestralui/eslint-plugin'
import { createGrammarConfigView } from '@thestralui/style-grammar/tooling'
import config from './thestralui.config'

const grammarConfig = createGrammarConfigView(config)

export default [
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { thestralui },
    rules: {
      'thestralui/valid-flat-values': ['error', { config: grammarConfig }],
    },
  },
]
```

Oxlint 1.56 and newer can load the same rule as an external JavaScript plugin.
Point `specifier` at the installed package and pass the serializable grammar
configuration as the rule option:

```json
{
  "jsPlugins": [
    {
      "name": "thestralui",
      "specifier": "@thestralui/eslint-plugin"
    }
  ],
  "rules": {
    "thestralui/valid-flat-values": [
      "error",
      {
        "config": {
          "shorthands": {
            "bg": "backgroundColor"
          },
          "mediaNames": ["sm"],
          "themeNames": ["dark"],
          "tokenNames": {
            "color": ["red", "blue"],
            "space": ["4", "6"]
          }
        }
      }
    ]
  }
}
```

`valid-flat-values` checks static string values on imported ThestralUI components
and `styled()` configs. It reports invalid clause grammar, configured
candidate/property mismatches, invalid payload shapes through the shared
payload validator, and obsolete v6 built-in names. It never fixes those
diagnostics. When a valid value differs only from style-grammar's canonical
print of the same parsed IR, the rule can safely collapse boundary whitespace
with ESLint's normal autofix.

Pass `strictPayloads: true` to enable strict validation of single-token clause payloads against configured tokens, theme values, and CSS keywords, catching typos like `bg="backgroun"` with did-you-mean suggestions.


## App guard preset

`configs.app` keeps product code on ThestralUI components and tokens. Add it to
an app's flat config next to `valid-flat-values`:

```ts
// eslint.config.ts
import thestralui, { configs } from '@thestralui/eslint-plugin'

export default [
  { files: ['**/*.{ts,tsx}'], ...configs.app },
]
```

| Rule | Reports |
| --- | --- |
| `no-foreign-ui` | React Native UI primitives that ThestralUI replaces (`View`, `Text`, `Pressable`, `TextInput`, …) and imports from other UI kits. `allow` keeps named exceptions; `packages` bans more libraries. |
| `no-host-elements` | Lowercase JSX such as `<div>` or `<button>`. `allow` lists permitted elements (for example SVG internals). |
| `no-style-overrides` | `style` and `className` on ThestralUI components, and raw numbers or px/rem/em lengths in spacing props. Use tokens or a variant. |
| `require-icon-button-label` | An icon-only Button with no visible text or accessible label. Supply an `aria-label` or associate a label with the control. |
| `strict-tokens` | A `createThestralUI` call whose settings do not set `allowedStyleValues: 'strict'`, the setting that makes only tokens type-check. |
| `no-glass-in-list` | A `Glass` from `@thestralui/glass` rendered in a list cell: an inline `renderItem`, `renderSectionHeader` or `renderSectionFooter` callback, or a `.map` callback in JSX. Each Glass is its own GPU pass. A warning. |
| `no-layered-glass` | An empty glass backdrop positioned absolutely, or a background or border on the parent of interactive Glass or GlassButton. Place the content inside the system surface and pass its colour as a native tint. |
| `no-nested-glass` | A `Glass` inside another `Glass` in the same JSX tree. `Glass.Group` is not a Glass and may wrap them. A warning. |

Lists, `Platform`, `StyleSheet` and other React Native APIs stay available.
Type-only imports are ignored. Record a reviewed exception with an ESLint
disable comment that states the reason (`-- reason`) and turn on
`linterOptions.reportUnusedDisableDirectives` so stale ones fail.
