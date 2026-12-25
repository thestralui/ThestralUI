import { namedCssColors } from '@thestralui/style-grammar/runtime'
import type { GetStyleState, Variable } from '../types'
import type { ConfigRevisionState } from './grammarConfig'
import { normalizeColor } from './normalizeColor'
import { isVariable, resolveVariableValue } from './resolveVariableValue'
import { getStyleFonts } from './styleFonts'
import { THEME_REF_PREFIX } from './themeRef'
import { warnOnce } from './warnOnce'
import { qualifiedToken } from './variableValue'

const isProd = process.env.NODE_ENV === 'production'
type ValueMaps = { direct: Map<string, any>; embedded?: Map<string, any> }
type ValueScopeCache = Map<string, ValueMaps>

const cssColorKeywords = isProd
  ? undefined
  : new Set([
      'inherit',
      'initial',
      'unset',
      'revert',
      'revert-layer',
      'currentcolor',
      'transparent',
      // CSS system colors, including legacy keywords still accepted by browsers.
      'accentcolor',
      'accentcolortext',
      'activetext',
      'buttonborder',
      'buttonface',
      'buttontext',
      'canvas',
      'canvastext',
      'field',
      'fieldtext',
      'graytext',
      'highlight',
      'highlighttext',
      'linktext',
      'mark',
      'marktext',
      'selecteditem',
      'selecteditemtext',
      'visitedtext',
      'activeborder',
      'activecaption',
      'appworkspace',
      'background',
      'buttonhighlight',
      'buttonshadow',
      'captiontext',
      'inactiveborder',
      'inactivecaption',
      'inactivecaptiontext',
      'infobackground',
      'infotext',
      'menu',
      'menutext',
      'scrollbar',
      'threeddarkshadow',
      'threedface',
      'threedhighlight',
      'threedlightshadow',
      'threedshadow',
      'window',
      'windowframe',
      'windowtext',
    ])

const shadowRecipeProperties = new Set(['boxShadow', 'textShadow', 'filter'])
// recipe keywords that are neither tokens nor colors
const shadowRecipeKeywords = new Set(['inset', 'none'])

export function createConfiguredValueResolver(grammar: ConfigRevisionState) {
  let valueCaches = new WeakMap<object, Map<string, ValueScopeCache>>()
  let passScopes = new WeakMap<GetStyleState, ValueScopeCache>()
  let valueCacheEntries = 0
  const valueCacheRoot = {}

  // `embedded` also runs the embedded-token pass when the direct lookup leaves the
  // value alone, and memoizes that result. it is a regex replace over most string
  // values, so repeating it every render of every element is the single largest
  // cost on this path.
  return function configuredValue(
    state: GetStyleState,
    property: string,
    raw: string,
    embedded = false,
    nativeColors?: Map<string, unknown>
  ): any {
    const tokens: Readonly<
      Record<string, Readonly<Record<string, Variable>> | undefined>
    > = state.conf.tokensParsed
    let name = raw
    let opacity: number | undefined
    const slash = raw.lastIndexOf('/')
    // A slash belongs to a dimension key such as size.1/2. Only paint
    // properties and compound colors accept an opacity suffix.
    if (
      slash > 0 &&
      (grammar.tokenCategory(property) === 'color' ||
        shadowRecipeProperties.has(property) ||
        property === 'backgroundImage')
    ) {
      const amount = +raw.slice(slash + 1)
      if (amount % 1 === 0 && amount >= 0 && amount <= 100) {
        name = raw.slice(0, slash)
        opacity = amount
      }
    }

    const safeArea =
      process.env.THESTRALUI_TARGET === 'native' && name.startsWith('safe-area-')
        ? (state.context?.insets?.[
            name.slice(10) as 'top' | 'bottom' | 'left' | 'right'
          ] ?? grammar.safeAreaVariable(name))
        : grammar.safeAreaVariable(name)
    if (safeArea !== undefined) {
      state.flatUsesSafeArea = true
      return safeArea
    }

    const fontProperty =
      property.startsWith('font') ||
      property === 'lineHeight' ||
      property === 'letterSpacing'
    const resolveValues = state.styleProps.resolveValues
    let byRaw: Map<string, any> | undefined
    if (!fontProperty && !nativeColors) {
      // the scope (theme identity, name, resolveValues) is fixed for a pass,
      // so resolve it once and key the per-value lookups
      // off interned property and raw strings instead of joining them into a key
      let scope = passScopes.get(state)
      if (scope === undefined) {
        const themeObject =
          state.theme && typeof state.theme === 'object' ? state.theme : valueCacheRoot
        let byScope = valueCaches.get(themeObject)
        if (!byScope) valueCaches.set(themeObject, (byScope = new Map()))
        const scopeKey = `${state.flatThemeName || ''}\u001f${resolveValues}`
        scope = byScope.get(scopeKey)
        if (!scope) byScope.set(scopeKey, (scope = new Map()))
        passScopes.set(state, scope)
      }
      let maps = scope.get(property)
      if (maps === undefined) scope.set(property, (maps = { direct: new Map() }))
      byRaw = embedded ? (maps.embedded ||= new Map()) : maps.direct
      const known = byRaw.get(raw)
      if (known !== undefined || byRaw.has(raw)) return known
    }

    let lookupName = name.charCodeAt(0) === 36 ? name.slice(1) : name
    let value: any
    let fromTheme = false
    // native FontLanguage swaps fonts through context, web swaps css variables
    const fonts =
      fontProperty && state.context?.language
        ? getStyleFonts(state)
        : state.conf.fontsParsed
    const explicit = qualifiedToken(tokens, lookupName)
    if (explicit) {
      // Explicit scale references also occur inside gradients and shadows.
      // Keep the recipe's property from changing their category.
      value = explicit
    } else if (property === 'fontFamily') {
      value = fonts[lookupName]?.family
    } else {
      const fontKey =
        property === 'fontSize'
          ? 'size'
          : property === 'fontWeight'
            ? 'weight'
            : property === 'lineHeight' || property === 'letterSpacing'
              ? property
              : ''
      if (fontKey) {
        const font =
          fonts[state.fontFamily || state.conf.defaultFontToken] ||
          fonts[state.conf.defaultFontToken]
        value = font?.[fontKey]?.[lookupName]
      } else {
        const category = grammar.tokenCategory(property)
        const dot = lookupName.indexOf('.')
        if (dot !== -1) {
          const prefix = lookupName.slice(0, dot)
          if (!category || prefix === category || prefix === 'color') {
            lookupName = lookupName.slice(dot + 1)
          }
        }
        value = category ? tokens[category]?.[lookupName] : undefined
        if (!value) {
          const first = lookupName.charCodeAt(0)
          if (
            category ||
            !(
              (first >= 48 && first <= 57) ||
              first === 43 ||
              first === 45 ||
              first === 46
            )
          ) {
            value =
              state.theme?.[lookupName] ||
              state.conf.themes?.[state.flatThemeName || '']?.[lookupName]
            fromTheme = !!value
            if (!value && !category) {
              value = tokens.space?.[lookupName] || tokens.color?.[lookupName]
            }
          }
        }
      }
    }

    if (!isProd && process.env.NODE_ENV === 'development') {
      const category =
        grammar.tokenCategory(property) ||
        grammar.tokenCategory(
          (state.conf.shorthands as Readonly<Record<string, string>>)[property] ||
            property
        )
      // shadow recipes contain color tokens alongside their lengths.
      if (
        category &&
        category !== 'color' &&
        category !== 'boxShadow' &&
        category !== 'textShadow' &&
        tokens.color?.[name]
      ) {
        warnOnce(`"${name}" contributes to "color", not "${property}"`)
      }

      if (!value && !fontProperty) {
        if (name.charCodeAt(0) === 36 || raw.charCodeAt(0) === 36) {
          const suggested = name.charCodeAt(0) === 36 ? name.slice(1) : raw.slice(1)
          warnOnce(
            `v2-token:${property}=${raw}`,
            `${property}="${raw}": v3 tokens have no "$" prefix, did you mean "${suggested}"?`
          )
        } else if (
          (category === 'size' ||
            category === 'space' ||
            category === 'radius' ||
            category === 'zIndex') &&
          /^-?\d+(?:\.\d+)?$/.test(name)
        ) {
          let nearest: string | undefined
          let minDistance = Infinity
          const rawNum = Number(name)
          const group = category ? tokens[category] : undefined
          if (group && Number.isFinite(rawNum)) {
            for (const key in group) {
              const val = group[key]?.val
              const valNum = typeof val === 'number' ? val : Number(val)
              if (Number.isFinite(valNum)) {
                const dist = Math.abs(valNum - rawNum)
                if (dist < minDistance) {
                  minDistance = dist
                  nearest = key
                }
              }
            }
          }
          if (nearest) {
            warnOnce(
              `numeric-token:${property}=${raw}`,
              `${property}="${raw}" was passed to CSS as-is${
                category === 'zIndex' ? '' : ' with px units'
              }${nearest ? `; nearest token is "${nearest}"` : ''}`
            )
          }
        } else if (
          category === 'color' &&
          /^[a-zA-Z0-9-]+$/.test(name) &&
          /[a-zA-Z]/.test(name)
        ) {
          const lower = name.toLowerCase()
          if (!namedCssColors.has(lower) && !cssColorKeywords?.has(lower)) {
            const themeKeys: string[] = []
            if (state.theme && typeof state.theme === 'object') {
              for (const k in state.theme) themeKeys.push(k)
            }
            if (state.conf.themes) {
              const active = state.conf.themes[state.flatThemeName || '']
              if (active) {
                for (const k in active) themeKeys.push(k)
              } else {
                for (const t in state.conf.themes) {
                  for (const k in state.conf.themes[t]) themeKeys.push(k)
                }
              }
            }
            let bestMatch: string | undefined
            let minDistance = 3
            for (const key of themeKeys) {
              if (Math.abs(key.length - name.length) > 2) continue
              const m = name.length
              const n = key.length
              const d: number[] = []
              for (let i = 0; i <= m; i++) d[i] = i
              for (let j = 1; j <= n; j++) {
                let prev = d[0]
                d[0] = j
                for (let i = 1; i <= m; i++) {
                  const temp = d[i]
                  d[i] =
                    name[i - 1] === key[j - 1] ? prev : Math.min(prev, d[i], d[i - 1]) + 1
                  prev = temp
                }
              }
              const dist = d[m]
              if (dist <= 2 && dist < minDistance) {
                minDistance = dist
                bestMatch = key
              }
            }
            warnOnce(
              `unknown-color:${property}=${raw}`,
              bestMatch
                ? `unknown color "${name}", did you mean "${bestMatch}"?`
                : `unknown color "${name}"`
            )
          }
        }
      }
    }
    let out = raw
    if (isVariable(value)) {
      out =
        resolveValues === 'except-theme' && fromTheme
          ? `${THEME_REF_PREFIX}${lookupName}${opacity !== undefined ? `/${opacity}` : ''}`
          : resolveVariableValue(nativeColors ? 'color' : property, value, resolveValues)
      if (opacity !== undefined) {
        out =
          process.env.THESTRALUI_TARGET === 'web'
            ? `color-mix(in srgb, ${out} ${opacity}%, transparent)`
            : (normalizeColor(out, opacity / 100) ?? out)
      }
    }
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      nativeColors &&
      out &&
      typeof out === 'object'
    ) {
      const reference = `__thestralui_native_color_${nativeColors.size}`
      nativeColors.set(reference, out)
      out = reference
    }
    if (embedded && out === raw) {
      const usedSafeArea = state.flatUsesSafeArea
      out = grammar.embeddedTokens(raw, (word) => {
        const resolved = configuredValue(state, property, word, false, nativeColors)
        // only a bare name can be a color token; literal colors pass through as authored
        if (
          resolved !== word ||
          !shadowRecipeProperties.has(property) ||
          shadowRecipeKeywords.has(word) ||
          !/^[a-z][\w-]*$/i.test(word)
        )
          return resolved
        // a shadow recipe word that is not one of the recipe's own tokens is its
        // color. react native has no currentColor, so it reads the inherited color
        if (process.env.THESTRALUI_TARGET === 'native' && word === 'currentColor') {
          const inherited = configuredValue(state, 'color', 'color', false, nativeColors)
          return inherited === 'color' ? word : inherited
        }
        return configuredValue(state, 'color', word, false, nativeColors)
      })
      // a safe-area token flips state as it resolves, so a cached hit would lose it
      if (!usedSafeArea && state.flatUsesSafeArea) return out
    }
    if (!fontProperty && !fromTheme && !nativeColors) {
      if (valueCacheEntries > 8192) {
        valueCaches = new WeakMap()
        passScopes = new WeakMap()
        valueCacheEntries = 0
      } else {
        valueCacheEntries++
        byRaw!.set(raw, out)
      }
    }
    return out
  }
}
