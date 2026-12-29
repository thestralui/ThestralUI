import { createVariable } from '@thestralui/ui/styling/createVariable'
import { formatDiagnostic } from '@thestralui/ui/runtime/formatDiagnostic'
import {
  setAuthoredThemeScheme,
  themeSchemeSelectorPrefix,
} from '@thestralui/ui/styling/theme/themes'
import type {
  DedupedThemes,
  RulesToInsert,
  ThemeParsed,
  TokensParsed,
} from '@thestralui/ui/styling/types/types'
import { readThemePalettes } from '@thestralui/web/styling/hydrate'
import { insertRules } from '@thestralui/web/styling/style-output'
export { getThemeNameFromSelector } from '@thestralui/web/styling/hydrate'
export {
  getCSSState,
  withCSSRequest,
  setNonce,
} from '@thestralui/web/server/node/request-store'
export {
  getAllRules,
  getAllSelectors,
  getRulesForIdentifier,
  shouldInsertStyleRules,
  stopAccumulatingRules,
  updateRules,
  wrapStyleRules,
} from '@thestralui/web/styling/style-output'

export function insertStyleRules(rulesToInsert: RulesToInsert) {
  insertRules(rulesToInsert, (detail) => {
    if (process.env.NODE_ENV !== 'development') return
    console.error(
      formatDiagnostic(
        'THESTRALUI_STYLE_INSERT',
        'insertStyleRules',
        'the stylesheet rejected a generated rule',
        'Fix or remove the invalid style declaration',
        'identifier,selector,target',
        detail
      )
    )
  })
}

export function scanAllSheets(
  collectThemes = false,
  tokens?: TokensParsed
): DedupedThemes | undefined {
  if (!collectThemes || process.env.THESTRALUI_TARGET !== 'web') return
  const colorVarToVal: Record<string, string> = Object.create(null)
  for (const token of Object.values(tokens?.color ?? {}))
    colorVarToVal[token.name] = token.val
  const { palettes, first } = readThemePalettes(colorVarToVal, themeSchemeSelectorPrefix)
  if (!palettes.size) return
  const themes: DedupedThemes = []
  for (const [name, { values, metadata, scheme }] of palettes) {
    const theme = Object.create(null) as ThemeParsed
    for (const key in tokens?.color) {
      theme[key] = createVariable({ key, name: key, val: tokens.color[key].val }) as any
    }
    for (const cssName in values) {
      const authored = metadata.keys?.[cssName]
      const key = typeof authored === 'string' ? authored : cssName
      const value = values[cssName]
      const numeric = metadata.numbers?.[cssName]
      // Use the winning declaration for numeric overrides. Keep the encoded
      // number as a fallback for unresolved generated variable references.
      let val: string | number = value
      if (typeof numeric === 'number') {
        if (value !== '' && Number.isFinite(Number(value))) val = Number(value)
        else if (value.startsWith('var(')) val = numeric
      }
      theme[key] = createVariable({ key, name: cssName, val }, true) as any
    }
    if (scheme) setAuthoredThemeScheme(theme, scheme)
    const entry = { names: [name], theme }
    if (name === first) themes.unshift(entry)
    else themes.push(entry)
  }
  return themes
}
