import type { RulesToInsert } from '@thestralui/contracts/styling/style-output'
import {
  hasDocument,
  perDocument,
  createRuntimeSheet,
  getCSSLayer,
} from './browserStyles'
import { ruleStore, getStyleNonce } from '@thestralui/web/server/node/request-store'

const isProd = process.env.NODE_ENV === 'production'

const documentStyles = perDocument(() => ({
  sheet: null as ReturnType<typeof createRuntimeSheet>,
  mountedProviders: 0,
  allSelectors: {} as Record<string, string>,
  totalSelectorsInserted: Object.create(null) as Record<string, number>,
}))

export const getAllSelectors = () => documentStyles().allSelectors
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
  const layer = getCSSLayer()
  return layer && css ? `@layer ${layer} {\n${css}\n}` : css
}

export function stopAccumulatingRules() {
  const styles = documentStyles()
  styles.mountedProviders++
  return () => {
    styles.mountedProviders--
  }
}

export function updateRules(identifier: string, rules: string[]) {
  if (process.env.THESTRALUI_RUNTIME !== 'island' && !documentStyles().mountedProviders) {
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

export function insertRules(
  rulesToInsert: RulesToInsert,
  report: (detail: { identifier: string; selector: string; target: string }) => void
) {
  if (
    process.env.THESTRALUI_RUNTIME === 'island' ||
    process.env.THESTRALUI_TARGET !== 'web'
  ) {
    return
  }

  if (!hasDocument()) return
  const styles = documentStyles()
  const { allSelectors, totalSelectorsInserted } = styles
  const sheet = (styles.sheet ??= createRuntimeSheet(getStyleNonce()))

  if (!sheet) return

  for (const key in rulesToInsert) {
    const [, , identifier, , rules] = rulesToInsert[key]

    if (!shouldInsertStyleRules(identifier)) {
      continue
    }

    const start = sheet.cssRules.length
    try {
      for (const rule of rules) {
        sheet.insertRule(rule, sheet.cssRules.length)
      }
      allSelectors[identifier] = rules.join('\n')
      totalSelectorsInserted[identifier] = (totalSelectorsInserted[identifier] || 0) + 1
      updateRules(identifier, rules)
    } catch {
      // A multi-rule style is one insertion. A later valid attempt must not
      // see either the partial CSS or a successful insertion count.
      while (sheet.cssRules.length > start) sheet.deleteRule(start)
      if (!isProd && process.env.NODE_ENV === 'development') {
        const rule = rules[0] || ''
        const selectorEnd = rule.indexOf('{')
        const owner =
          'ownerNode' in sheet ? (sheet.ownerNode as HTMLStyleElement | null) : null
        report({
          identifier,
          selector: (selectorEnd === -1 ? rule : rule.slice(0, selectorEnd)).trim(),
          target: owner
            ? `${owner.nodeName.toLowerCase()}${owner.id ? `#${owner.id}` : ''}`
            : sheet.constructor?.name || 'CSSStyleSheet',
        })
      }
    }
  }
}

const maxToInsert = +(process.env.THESTRALUI_INSERT_SELECTOR_TRIES || 1)

export function shouldInsertStyleRules(identifier: string) {
  if (process.env.IS_STATIC === 'is_static') {
    return true
  }
  const total = documentStyles().totalSelectorsInserted[identifier] || 0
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
