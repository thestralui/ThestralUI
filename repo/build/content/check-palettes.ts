import { createHash } from 'node:crypto'
import { hsla, parseToHsla } from '../../../packages/core/src/color/hsla'
import * as palettes from '../../../packages/content/palettes/src'
import { v5ColorScales } from '../../../packages/content/themes/src/v5-color-scales'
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

// Frozen from the previous converter over every shipped value, before removing
// the dependency. Include the raw channels, all fade steps and the original
// opacity so a rounding change cannot hide behind the formatted color.
function checkConversions(values: readonly string[], expected: string) {
  const rows = [...new Set(values)].sort().map((color) => {
    const channels = parseToHsla(color)
    const [h, s, l] = channels
    return [
      color,
      [
        channels,
        ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((a) => hsla(h, s, l, a)),
        hsla(...channels),
      ],
    ]
  })
  deepStrictEqual(
    createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
    expected
  )
}

checkConversions(
  colors,
  '3857c632a8d03c60dd38c1689bd94f1ce0bc5f206cd24a7177606bb5fe40dbaa'
)
checkConversions(
  v5Colors,
  '3ee760db911fd48908699952bd82417ec22b79b8c22445b610196733bd26ae61'
)
checkConversions(
  subtleColors,
  '7929edcfdc987ea1dcf32ff4dd6ece8fd903c6befba434232eb5753bf176565d'
)
checkConversions(
  Object.values(palettes).flatMap((scale) => Object.values(scale)),
  'baac8ff4865fabab2cde4e6d1cd5fc77e22fac9f02397e4dd94e9ad3b27c3d30'
)
checkConversions(
  Object.values(v5ColorScales).flatMap((scale) => [...scale.light, ...scale.dark]),
  'cdff8c14a8024e1ae3149efb0bdfa6b2bfcb08eabbda763b71dbb9f9bea2810e'
)
