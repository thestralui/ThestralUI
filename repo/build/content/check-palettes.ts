import { deepStrictEqual } from 'node:assert'
import { themes as authoredThemes } from '../../../packages/content/themes/src/themes.generate'
import { colors, themes } from '../../../packages/content/themes/src/generated'
import {
  colors as v5Colors,
  themes as v5Themes,
} from '../../../packages/content/themes/src/generated-v5'
import {
  colors as subtleColors,
  themes as subtleThemes,
} from '../../../packages/content/themes/src/generated-v5-subtle'

// All three serialized tables must be recoverable from their shipped palettes.
deepStrictEqual(themes, authoredThemes)

for (const [palette, table] of [
  [colors, themes],
  [v5Colors, v5Themes],
  [subtleColors, subtleThemes],
] as const) {
  const available = new Set<unknown>(palette)
  const used = new Set(Object.values(table).flatMap((theme) => Object.values(theme)))
  deepStrictEqual(
    [...used].filter((color) => !available.has(color)),
    []
  )
}
