import { cache } from 'react'
import type { GetCSSState } from './createDesignSystem'
import { StyleObjectIdentifier, StyleObjectRules } from '@thestralui/helpers'
import { createVariable } from '../createVariable'
import { formatDiagnostic } from './formatDiagnostic'
import { setAuthoredThemeScheme, themeSchemeSelectorPrefix } from './themes'
import type { DedupedThemes, RulesToInsert, ThemeParsed, TokensParsed } from '../types'

const isProd = process.env.NODE_ENV === 'production'

// only cache thestralui styles
// kept separate: allSelectors stores rule text for inspection, totalSelectorsInserted counts stylesheet insertions
const scannedCache = new WeakMap<CSSStyleSheet, string>()
const totalSelectorsInserted: Record<string, number> = Object.create(null)
const allSelectors: Record<string, string> = {}
type RuleStore = {
  rules: Record<string, [text: string, rules: string[]]>
  sorted?: string[]
  cursors?: WeakMap<GetCSSState, GetCSSState>
  owner?: number
}
const createStore = (): RuleStore => ({ rules: Object.create(null) })
const persistent = createStore()
const server =
  process.env.THESTRALUI_TARGET === 'web' &&
  typeof document === 'undefined' &&
  (!process.env.IS_STATIC || process.env.IS_STATIC === 'false')
const createRequest = (): RuleStore => ({ ...createStore(), cursors: new WeakMap() })
const requestStore = server ? cache(createRequest) : undefined
const asyncHooks =
  server && typeof process !== 'undefined'
    ? process.getBuiltinModule?.('node:async_hooks')
    : undefined
const requests = asyncHooks && new asyncHooks.AsyncLocalStorage<RuleStore>()
let synchronousRequest: RuleStore | undefined

/**
 * Run one server render and all its CSS extractions together. Classic React
 * DOM streams schedule work in child tasks, so establish the request before
 * calling the renderer. Asynchronous callbacks require Node async context.
 */
export function withCSSRequest<T>(render: () => T): T {
  if (!server) return render()
  if (requests) return requests.run(createRequest(), render)
  const previous = synchronousRequest
  synchronousRequest = createRequest()
  try {
    return render()
  } finally {
    synchronousRequest = previous
  }
}

function currentRequest(write = false) {
  const local = (requests && requests.getStore()) || synchronousRequest
  if (local?.cursors) return local
  if (!requestStore) return
  if (local && (!write || (asyncHooks && local.owner === asyncHooks.executionAsyncId())))
    return local
  // React.cache returns a fresh result on each call outside a request.
  const fromReact = requestStore()
  return fromReact === requestStore() ? fromReact : undefined
}

export function getCSSState(session: GetCSSState): GetCSSState {
  if (!server) return session
  const cursors = currentRequest()?.cursors
  // Unscoped callers must not consume another response's cursor.
  if (!cursors) return { static: null }
  let state = cursors.get(session)
  if (!state) {
    state = { static: null }
    cursors.set(session, state)
  }
  return state
}

// Legacy synchronous renderers can extract immediately without a wrapper.
// Never keep their abandoned rules in a process-wide stylesheet.
let transient: RuleStore | undefined
function ruleStore(write = false) {
  if (!server) return persistent
  const request = currentRequest(write)
  if (request) return request
  if (requests && asyncHooks) {
    if (!write) return persistent
    // A child render can inherit a startup buffer. Fork on its first write
    // and release implicit buffers after this turn, even on a long-lived host.
    const local = createStore()
    local.owner = asyncHooks.executionAsyncId()
    requests.enterWith(local)
    setTimeout(() => {
      local.rules = Object.create(null)
      local.sorted = undefined
      local.owner = undefined
    }, 0)
    return local
  }
  if (!transient) {
    transient = createStore()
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

    const palettes = new Map<string, PaletteDeclarations>()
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
        for (const { names, values, metadata, scheme } of out ?? []) {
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
              Object.assign(
                (target.metadata.numbers ??= Object.create(null)),
                metadata.numbers
              )
            if (scheme) target.scheme = scheme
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

type PaletteDeclarations = {
  values: Record<string, string>
  scheme?: 'light' | 'dark'
  metadata: {
    first?: string
    keys?: Record<string, string>
    numbers?: Record<string, number>
  }
}
type HydratedTheme = PaletteDeclarations & { names: string[] }

function addThemesFromCSS(cssStyleRule: CSSStyleRule): HydratedTheme | undefined {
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
    if (
      alias &&
      typeof document !== 'undefined' &&
      typeof getComputedStyle === 'function'
    ) {
      rootComputedStyle ||= getComputedStyle(document.documentElement)
      value =
        colorVarToVal[alias] ??
        (rootComputedStyle.getPropertyValue('--' + alias).trim() || value)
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

  // the shared root rule names no theme
  if (!names.size) return

  return {
    names: [...names],
    values,
    metadata,
    scheme,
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

let sheet: Pick<CSSStyleSheet, 'cssRules' | 'insertRule' | 'deleteRule'> | null = null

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

// Mounted theme edits need to appear in getCSS() while they are live.
// Their last consumer also owns removal from the extraction store.
export function registerLiveRules(identifier: string, rules: string[]) {
  const store = ruleStore(true)
  const entry: [string, string[]] = [rules.join(' '), rules]
  store.rules[identifier] = entry
  store.sorted = undefined
  return () => {
    if (store.rules[identifier] === entry) {
      delete store.rules[identifier]
      store.sorted = undefined
    }
  }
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
    const start = sheet.cssRules.length
    try {
      for (const rule of rules) {
        sheet.insertRule(rule, sheet.cssRules.length)
      }
      allSelectors[identifier] = rules.join('\n')
      totalSelectorsInserted[identifier] = (totalSelectorsInserted[identifier] || 0) + 1
      updateRules(identifier, rules)
    } catch (err) {
      // A multi-rule style is one insertion. A later valid attempt must not
      // see either the partial CSS or a successful insertion count.
      while (sheet.cssRules.length > start) sheet.deleteRule(start)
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
