import { getDocumentSheets, getRootStyle } from './browserStyles'

type PaletteDeclarations = {
  values: Record<string, string>
  scheme?: 'light' | 'dark'
  metadata: {
    first?: string
    keys?: Record<string, string>
    numbers?: Record<string, number>
  }
}

export function readThemePalettes(
  colorVarToVal: Record<string, string>,
  themeSchemeSelectorPrefix: string
) {
  const palettes = new Map<string, PaletteDeclarations>()
  let first = 'light'
  let rootComputedStyle: CSSStyleDeclaration | null = null
  const sheets = getDocumentSheets()
  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i]
    let rules: CSSRuleList
    try {
      // An inaccessible cross-origin sheet does not contribute palettes.
      rules = sheet.cssRules
    } catch {
      continue
    }
    if (rules) readRules(rules)
  }
  return { palettes, first }

  function readRules(rules: CSSRuleList) {
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i]
      if (rule instanceof CSSStyleRule) {
        if (rule.selectorText.includes('.tm_xxt')) readPalette(rule)
      } else if ('cssRules' in rule) {
        const nested = (rule as CSSGroupingRule).cssRules
        if (nested) readRules(nested)
      }
    }
  }

  function readPalette(cssStyleRule: CSSStyleRule) {
    const selectors = cssStyleRule.selectorText.split(',')
    const style = cssStyleRule.style
    const values: Record<string, string> = Object.create(null)
    let metadata: PaletteDeclarations['metadata'] = {}
    let scheme: PaletteDeclarations['scheme']
    const encoded = style.getPropertyValue('--_tm_meta').trim()
    if (encoded) {
      try {
        metadata = JSON.parse(decodeURIComponent(encoded.slice(1, -1))) ?? {}
      } catch {
        // An older stylesheet can still be read by its CSS names.
      }
    }
    const prefix = '--' + (process.env.THESTRALUI_CSS_VARIABLE_PREFIX || '')
    for (let index = 0; index < style.length; index++) {
      const property = style.item(index)
      if (!property.startsWith(prefix) || property === '--_tm_meta') continue
      const name = property.slice(prefix.length)
      let value = style.getPropertyValue(property).trim()
      const alias = /^var\(--([^,)]+)\)$/.exec(value)?.[1]
      if (alias) {
        rootComputedStyle ||= getRootStyle()
        value =
          colorVarToVal[alias] ??
          (rootComputedStyle?.getPropertyValue('--' + alias).trim() || value)
      }
      values[name] = value
    }

    const names = new Set<string>()

    // loop selectors and build deduped
    for (const selector of selectors) {
      const marker = selector.trim()
      if (marker.startsWith(themeSchemeSelectorPrefix)) {
        const authored = marker.slice(themeSchemeSelectorPrefix.length)
        if (authored === 'light' || authored === 'dark') scheme = authored
        continue
      }
      const themeName = getThemeNameFromSelector(selector)
      if (themeName) names.add(themeName)
    }

    if (!names.size) return
    if (metadata.first) first = metadata.first
    for (const name of names) {
      let target = palettes.get(name)
      if (!target) {
        target = { values: Object.create(null), metadata: {} }
        palettes.set(name, target)
      }
      // A bundler may split metadata and declarations across rules or
      // stylesheets. Cascade by CSS name before restoring authored keys.
      Object.assign(target.values, values)
      if (metadata.keys)
        Object.assign((target.metadata.keys ??= Object.create(null)), metadata.keys)
      if (metadata.numbers)
        Object.assign((target.metadata.numbers ??= Object.create(null)), metadata.numbers)
      if (scheme) target.scheme = scheme
    }
  }
}
export function getThemeNameFromSelector(selector: string): string | undefined {
  if (selector === ' .tm_xxt') return
  const lastThemeSelectorIndex = selector.lastIndexOf('.t_')
  if (lastThemeSelectorIndex === -1) return

  // A selector may qualify the class for specificity, for example
  // `.t_light_blue:not(#t_theme_full_name)`. Only the class identifier is a
  // theme name; retaining the pseudo-class would double the client theme set.
  const name = selector
    .slice(lastThemeSelectorIndex + 3)
    .match(/^[\w\u0080-\uFFFF-]+/)?.[0]
  if (!name) return

  const scheme = /\.t_(dark|light)\s+$/.exec(
    selector.slice(0, lastThemeSelectorIndex)
  )?.[1]
  const themeName = scheme && scheme !== name ? `${scheme}_${name}` : name
  if (themeName === 'light_dark' || themeName === 'dark_light') return
  return themeName
}
