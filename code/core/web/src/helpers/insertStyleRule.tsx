import { cache } from 'react'
import { StyleObjectIdentifier, StyleObjectRules } from '@thestralui/helpers'
import { createVariable } from '../createVariable'
import { formatDiagnostic } from './formatDiagnostic'
import {
  copyAuthoredThemeScheme,
  setAuthoredThemeScheme,
  themeSchemeSelectorPrefix,
} from './themes'
import type {
  DedupedTheme,
  DedupedThemes,
  RulesToInsert,
  ThemeParsed,
  TokensParsed,
} from '../types'

const isProd = process.env.NODE_ENV === 'production'

// only cache thestralui styles
// kept separate: allSelectors stores rule text for inspection, totalSelectorsInserted counts stylesheet insertions
const scannedCache = new WeakMap<CSSStyleSheet, string>()
const totalSelectorsInserted: Record<string, number> = Object.create(null)
const allSelectors: Record<string, string> = {}
type RuleStore = {
  rules: Record<string, [text: string, rules: string[]]>
  sorted?: string[]
}
const createStore = (): RuleStore => ({ rules: Object.create(null) })
const persistent = createStore()
const server =
  process.env.THESTRALUI_TARGET === 'web' &&
  typeof document === 'undefined' &&
  (!process.env.IS_STATIC || process.env.IS_STATIC === 'false')
const requestStore = cache(createStore)
// Classic React DOM does not supply a React request cache. In Node the
// current request's async context keeps its rules through suspended work,
// without a process-wide map of requests or a dependency in browser bundles.
const asyncHooks =
  server && typeof process !== 'undefined'
    ? process.getBuiltinModule?.('node:async_hooks')
    : undefined
const requests = asyncHooks && new asyncHooks.AsyncLocalStorage<RuleStore>()
let transient: RuleStore | undefined

function ruleStore(write = false) {
  if (!server) return persistent
  const request = requestStore()
  if (request === requestStore()) return request
  if (requests) {
    const current = requests.getStore()
    if (current) return current
    if (!write) return persistent
    requests.enterWith(request)
    return request
  }
  // A synchronous renderer on a host without async context can still
  // extract immediately. Release abandoned buffers on the next turn.
  if (!transient) {
    transient = request
    queueMicrotask(() => {
      transient = undefined
    })
  }
  return transient
}

export const getAllSelectors = () => allSelectors
export const getRulesForIdentifier = (identifier: string) =>
  ruleStore().rules[identifier]?.[1]

export function getAllRules() {
  if (process.env.THESTRALUI_RUNTIME === 'island') return []
  const store = ruleStore()
  return (store.sorted ??= Object.keys(store.rules)
    .sort()
    .map((key) => store.rules[key][0]))
}

export function wrapStyleRules(css: string): string {
  const layer = process.env.THESTRALUI_CSS_LAYER
  return layer && css ? `@layer ${layer} {\n${css}\n}` : css
}

// once react 19 onyl supported we can remove most of this
// gets existing ones (client side)
// takes ~0.1ms for a fairly large page
// used now for three things:
//   1. debugging at dev time
//   2. avoid duplicate insert styles at runtime
//   3. used now for merging transforms atomically

// multiple sheets could have the same ids so we have to count

let lastScannedSheets: Set<CSSStyleSheet> | null = null

export function scanAllSheets(
  collectThemes = false,
  tokens?: TokensParsed
): DedupedThemes | undefined {
  // runtime components still emit styles alongside the config CSS artifact.
  // an island only scans when rebuilding empty client themes from that artifact
  if (process.env.THESTRALUI_RUNTIME !== 'island' || collectThemes) {
    if (process.env.THESTRALUI_TARGET !== 'web') return
    if (typeof document === 'undefined') return

    const palettes = new Map<string, ThemeParsed>()
    let first: string | undefined
    // A new scan may follow a CSS swap, or a different token configuration.
    rootComputedStyle = null
    colorVarToVal = {}
    for (const token of Object.values(tokens?.color ?? {})) {
      colorVarToVal[token.name] = token.val
    }

    const sheets = document.styleSheets || []
    const prev = lastScannedSheets
    const current = new Set(sheets as any as CSSStyleSheet[])

    for (const sheet of current) {
      if (sheet) {
        const out = updateSheetStyles(sheet, false, collectThemes)
        for (const { names, theme, defaultName } of out ?? []) {
          if (defaultName) first = defaultName
          for (const name of names) {
            let target = palettes.get(name)
            if (!target) {
              target = Object.create(null) as ThemeParsed
              for (const key in tokens?.color) {
                target[key] = createVariable({
                  key,
                  name: key,
                  val: tokens.color[key].val,
                }) as any
              }
              palettes.set(name, target)
            }
            copyAuthoredThemeScheme(Object.assign(target, theme), theme)
          }
        }
      }
    }

    lastScannedSheets = current

    if (prev) {
      for (const sheet of prev) {
        if (sheet && !current.has(sheet)) {
          updateSheetStyles(sheet, true)
        }
      }
    }

    if (!palettes.size) return
    first ??= 'light'
    const themes: DedupedThemes = []
    for (const [name, theme] of palettes) {
      const entry = { names: [name], theme }
      if (name === first) themes.unshift(entry)
      else themes.push(entry)
    }
    return themes
  }
}

const bailAfter = /* @__PURE__ */ Number(
  process.env.THESTRALUI_BAIL_AFTER_SCANNING_X_CSS_RULES || 8000
)

function updateSheetStyles(
  sheet: CSSStyleSheet,
  remove = false,
  collectThemes = false
): HydratedTheme[] | undefined {
  // avoid errors on cross origin sheets
  // https://stackoverflow.com/questions/49993633/uncaught-domexception-failed-to-read-the-cssrules-property
  let rules: CSSRule[]
  try {
    if (!sheet.cssRules) {
      return
    }
    rules = flattenCSSRules(sheet.cssRules)
  } catch {
    return
  }

  const firstSelector = getThestralUISelector(rules[0], collectThemes)?.[0]
  const lastSelector = getThestralUISelector(rules[rules.length - 1], collectThemes)?.[0]
  const cacheKey = `${rules.length}${firstSelector}${lastSelector}`
  const lastScanned = scannedCache.get(sheet)

  if (!remove) {
    // avoid re-scanning
    if (!collectThemes && lastScanned === cacheKey) {
      return
    }
  }

  const len = rules.length
  let fails = 0

  let dedupedThemes: HydratedTheme[] | undefined

  for (let i = 0; i < len; i++) {
    const rule = rules[i]
    if (!(rule instanceof CSSStyleRule)) continue

    const response = getThestralUISelector(rule, collectThemes)

    if (response) {
      // reset to 0 on any success as eg every other theme scan we get empty
      fails = 0
    } else {
      fails++
      if (!collectThemes && fails > bailAfter) {
        // conservatively bail out of non-thestralui sheets
        return
      }
      continue
    }

    const [, cssRule, isTheme] = response

    if (isTheme) {
      const deduped = addThemesFromCSS(cssRule)
      if (deduped) {
        dedupedThemes ||= []
        dedupedThemes.push(deduped)
      }
      continue
    }
  }

  scannedCache.set(sheet, cacheKey)

  return dedupedThemes
}

function flattenCSSRules(rules: CSSRuleList, output: CSSRule[] = []): CSSRule[] {
  for (let index = 0; index < rules.length; index++) {
    const rule = rules[index]
    if (rule instanceof CSSStyleRule) {
      output.push(rule)
      continue
    }
    if ('cssRules' in rule) {
      const nested = (rule as CSSGroupingRule).cssRules
      if (nested) flattenCSSRules(nested, output)
    }
  }
  return output
}

let colorVarToVal: Record<string, string>
let rootComputedStyle: CSSStyleDeclaration | null = null

type HydratedTheme = DedupedTheme & { defaultName?: string }

function addThemesFromCSS(cssStyleRule: CSSStyleRule): HydratedTheme | undefined {
  const selectors = cssStyleRule.selectorText.split(',')
  const style = cssStyleRule.style
  const values: ThemeParsed = Object.create(null)
  let metadata: {
    first?: string
    keys?: Record<string, string>
    numbers?: Record<string, number>
  } = {}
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
    const authored = metadata.keys?.[name]
    const key = typeof authored === 'string' ? authored : name
    let value = style.getPropertyValue(property).trim()
    const alias = /^var\(--([^,)]+)\)$/.exec(value)?.[1]
    if (alias) {
      rootComputedStyle ||= getComputedStyle(document.documentElement)
      value =
        colorVarToVal[alias] ??
        (rootComputedStyle.getPropertyValue('--' + alias).trim() || value)
    }
    const numeric = metadata.numbers?.[name]
    values[key] = createVariable(
      { key, name, val: typeof numeric === 'number' ? numeric : value },
      true
    ) as any
  }

  const names = new Set<string>()

  // loop selectors and build deduped
  for (const selector of selectors) {
    const marker = selector.trim()
    if (marker.startsWith(themeSchemeSelectorPrefix)) {
      const scheme = marker.slice(themeSchemeSelectorPrefix.length)
      if (scheme === 'light' || scheme === 'dark') setAuthoredThemeScheme(values, scheme)
      continue
    }
    const themeName = getThemeNameFromSelector(selector)
    if (themeName) names.add(themeName)
  }

  // the shared root rule names no theme
  if (!names.size) return

  return {
    names: [...names],
    theme: values,
    defaultName: metadata.first,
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

const thestraluiSelectorRegex = /\.tm_xxt/

function getThestralUISelector(
  rule: CSSRule | null,
  collectThemes = false
): readonly [string, CSSStyleRule] | [string, CSSStyleRule, true] | undefined {
  if (rule instanceof CSSStyleRule) {
    const text = rule.selectorText

    if (thestraluiSelectorRegex.test(text)) {
      const id = getIdentifierFromThestralUISelector(
        // next.js minifies it so its in front
        text.replace(thestraluiSelectorRegex, '')
      )
      return collectThemes ? [id, rule, true] : [id, rule]
    }
  } else if (rule instanceof CSSMediaRule) {
    // thestralui only ever inserts 1 rule per media
    if (rule.cssRules.length > 1) return
    return getThestralUISelector(rule.cssRules[0])
  }
}

const getIdentifierFromThestralUISelector = (selector: string) => {
  const dotIndex = selector.indexOf(':')
  if (dotIndex > -1) {
    return selector.slice(7, dotIndex)
  }
  return selector.slice(7)
}

let sheet: Pick<CSSStyleSheet, 'cssRules' | 'insertRule'> | null = null

let mountedProviders = 0
export function stopAccumulatingRules() {
  mountedProviders++
  return () => {
    mountedProviders--
  }
}

export function updateRules(identifier: string, rules: string[]) {
  if (process.env.THESTRALUI_RUNTIME !== 'island' && !mountedProviders) {
    const store = ruleStore(true)
    store.rules[identifier] = [rules.join(' '), rules]
    store.sorted = undefined
  }
  return true
}

let nonce = ''
export { nonce as styleNonce }
export function setNonce(_: string) {
  nonce = _
}

export function insertStyleRules(rulesToInsert: RulesToInsert) {
  if (
    process.env.THESTRALUI_RUNTIME === 'island' ||
    process.env.THESTRALUI_TARGET !== 'web'
  ) {
    return
  }

  if (!sheet && document.head) {
    const styleTag = document.createElement('style')
    styleTag.id = '_thestralui-styles'
    if (nonce) {
      styleTag.nonce = nonce
    }
    const rootSheet = document.head.appendChild(styleTag).sheet
    const layer = process.env.THESTRALUI_CSS_LAYER
    sheet = rootSheet
    if (rootSheet && layer) {
      const index = rootSheet.insertRule(`@layer ${layer} {}`, rootSheet.cssRules.length)
      const layerRule = rootSheet.cssRules[index]
      if ('cssRules' in layerRule && 'insertRule' in layerRule)
        sheet = layerRule as CSSGroupingRule
    }
  }

  if (!sheet) return

  for (const key in rulesToInsert) {
    const styleObject = rulesToInsert[key]
    const identifier = styleObject[StyleObjectIdentifier]

    if (!shouldInsertStyleRules(identifier)) {
      continue
    }

    const rules = styleObject[StyleObjectRules]
    allSelectors[identifier] = rules.join('\n')
    totalSelectorsInserted[identifier] = (totalSelectorsInserted[identifier] || 0) + 1
    updateRules(identifier, rules)

    try {
      for (const rule of rules) {
        sheet.insertRule(rule, sheet.cssRules.length)
      }
    } catch (err) {
      if (!isProd && process.env.NODE_ENV === 'development') {
        const rule = rules[0] || ''
        const selectorEnd = rule.indexOf('{')
        const owner =
          'ownerNode' in sheet ? (sheet.ownerNode as HTMLElement | null) : null
        console.error(
          formatDiagnostic(
            'THESTRALUI_STYLE_INSERT',
            'insertStyleRules',
            'the stylesheet rejected a generated rule',
            'Fix or remove the invalid style declaration',
            'identifier,selector,target',
            {
              identifier,
              selector: (selectorEnd === -1 ? rule : rule.slice(0, selectorEnd)).trim(),
              target: owner
                ? `${owner.nodeName.toLowerCase()}${owner.id ? `#${owner.id}` : ''}`
                : sheet.constructor?.name || 'CSSStyleSheet',
            }
          )
        )
      }
    }
  }
}

// The way browser or next.js work you end up with CSS being removed *after* the new CSS loads for the upcoming page
// this causes many bugs. We defaulted to "2" here for safety, meaning we sacrificed some performance
// setting THESTRALUI_INSERT_SELECTOR_TRIES=1 will be faster so long as you are concatting your CSS together

const maxToInsert = +(process.env.THESTRALUI_INSERT_SELECTOR_TRIES || 1)

export function shouldInsertStyleRules(identifier: string) {
  if (process.env.IS_STATIC === 'is_static') {
    return true
  }
  const total = totalSelectorsInserted[identifier] || 0
  if (!isProd && process.env.NODE_ENV === 'development') {
    if (total > +(process.env.THESTRALUI_STYLE_INSERTION_WARNING_LIMIT || 10)) {
      console.warn(
        `Warning: inserting many CSS rules, you may be animating something and generating many CSS insertions, which can degrade performance. Instead, try using the "disableClassName" property on elements that change styles often. To disable this warning set THESTRALUI_STYLE_INSERTION_WARNING_LIMIT from 50000 to something higher`
      )
    }
  }
  // note we are being conservative allowing duplicates
  return total < maxToInsert
}
