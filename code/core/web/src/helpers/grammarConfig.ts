// leaf subpath on purpose: the barrel pulls in the transition parser, which
// belongs to drivers and the compiler, not to every app that imports core
import { canonicalTransitionProperty } from '@thestralui/animation-helpers/propertyNames'
import { platformMatches } from '@thestralui/constants'
import { simpleHash } from '@thestralui/helpers'
import {
  addTransformValue,
  finalizeTransformAccumulator,
  canonicalStateModifierNames,
  compileModifierVocabulary,
  configRevisionSymbol,
  isContainerSizeQueryText,
  modifierKindMedia,
  modifierKindPlatform,
  modifierKindState,
  parseFlatValue,
  stateModifierSelectors,
  type CompiledModifierVocabulary,
} from '@thestralui/style-grammar/runtime'

import type { StaticConfig, ThestralUIInternalConfig } from '../types'
import { classifyBorderComponents, splitComponents } from './borderComponents'
import { stylePropsUnitless } from '@thestralui/helpers'
import { resolveVariableValue } from './resolveVariableValue'
import type { createStylePiece } from '../style'
import { resolveStyleStaticConfig } from './styleStaticConfigCore'
import type { StyleStaticConfig } from './styleStaticConfig'
import { styleSlot, webStyleProperty } from './styleSlot'
import { getConfigRevisionState, type ConfigWithRevision } from './configRevisionState'
export { getConfigRevisionState } from './configRevisionState'
import { conditionFromKey } from './styleCondition'
import { createConfiguredValueResolver } from './configuredValue'
import { canGenerateCSS, createAtomicSlotCache } from './atomicSlotCache'
import { mediaObjectToString } from './mediaObjectToString'
import { getTokenCategoryForProperty, type RuntimeTokenCategory } from './tokenCategories'
import { expandSafeAreaValue } from './resolveSafeArea'
import { resolveSafeAreaVariable } from './resolveSafeAreaVariable'

function cssValue(value: any, property: string): any {
  if (
    property === 'lineHeight' ||
    property.startsWith('--') ||
    property in stylePropsUnitless
  )
    return value
  if (typeof value?.__getValue === 'function') value = value.__getValue()
  return typeof value === 'number' ? `${value}px` : value
}

const webStylePiece = {
  styleSlot,
  webStyleProperty,
  addTransformValue,
  finalizeTransformAccumulator,
  normalizeValue: cssValue,
  condition: conditionFromKey,
  resolveVariableValue,
}

export type ConfigRevisionPart =
  | 'media'
  | 'themeNames'
  | 'themeVariables'
  | 'tokens'
  | 'fonts'
  | 'shorthands'

export type ConfigRevisionParts = Readonly<Record<ConfigRevisionPart, string>>

export interface ConfigRevisionSnapshot {
  revision: string
  parts: ConfigRevisionParts
}

export interface ConfigRevisionState {
  revision: number
  modifiers: CompiledModifierVocabulary
  mediaQueries: Readonly<Record<string, string>>
  resolveCondition(name: string): ConditionModifier | null
  tokenCategory(property: string): RuntimeTokenCategory | undefined
  expandSafeArea: typeof expandSafeAreaValue
  safeAreaVariable: typeof resolveSafeAreaVariable
  atomicSlots?: ReturnType<typeof createAtomicSlotCache>
  configuredValue: ReturnType<typeof createConfiguredValueResolver>
  parseFlatValue: typeof parseFlatValue
  styleStaticConfig(
    staticConfig: StaticConfig,
    conf: ThestralUIInternalConfig,
    validStyles: Readonly<Record<string, boolean>>,
    makePiece: typeof createStylePiece
  ): StyleStaticConfig
  webStylePiece?: typeof webStylePiece
  propertyKind(property: string): number
  compositeValue(
    property: string,
    raw: string,
    context: any,
    resolve: (context: any, property: string, raw: string) => any
  ): string | undefined
  normalizeTransition(value: string): string
  embeddedTokens(value: string, resolve: (token: string) => any): string
  snapshot?: ConfigRevisionSnapshot
}

export type ConditionModifier = [
  name: string,
  kind: number,
  rank: number,
  selectorOrQuery?: string,
  groupOrSize?: string,
  containerName?: string,
  platformActive?: boolean,
]

const propertyKinds = /* @__PURE__ */ (() => {
  const kinds: Record<string, number> = Object.create(null)
  for (const [index, properties] of [
    'shadowColor',
    'shadowOffset',
    'shadowOpacity',
    'shadowRadius',
    'matrix perspective rotateX rotateY rotateZ scaleZ skewX skewY',
    'textShadowColor textShadowOffset textShadowRadius',
    'border borderTop borderRight borderBottom borderLeft borderBlock borderInline outline',
    'padding paddingBlock paddingInline margin marginBlock marginInline inset insetBlock insetInline borderRadius',
  ].entries()) {
    for (const key of properties.split(' ')) kinds[key] = index + 1
  }
  return kinds
})()
const propertyKind = (key: string) => propertyKinds[key] || 0

export function prepareConfigRevision(
  config: ThestralUIInternalConfig
): ConfigRevisionState {
  const target = config as ConfigWithRevision
  const previous = target[configRevisionSymbol]
  // Reentrant readers can finish against the previous revision without
  // forcing either of its rendering caches to be created.
  const captured: ConfigRevisionState = Object.create(previous ?? null)
  const revision = (previous?.revision ?? 0) + 1
  captured.revision = revision
  if (previous) {
    target[configRevisionSymbol] = captured
  } else {
    Object.defineProperty(config, configRevisionSymbol, {
      configurable: true,
      writable: true,
      value: captured,
    })
  }

  // read each authored grammar section once. everything after this point is
  // derived from these call-stack locals.
  const media = config.media || {}
  const themes = config.themes || {}

  const mediaNames = Object.keys(media)
  const themeNames = Object.keys(themes)
  const modifiers = compileModifierVocabulary({ mediaNames, themeNames })
  const mediaQueries = Object.create(null) as Record<string, string>
  for (const name of mediaNames) {
    mediaQueries[name] = mediaObjectToString(media[name])
  }
  const conditionModifiers = Object.create(null) as Record<
    string,
    ConditionModifier | null
  >
  for (const name in modifiers) {
    const code = modifiers[name]
    const kind = code & 7
    const rank = code >> 3
    conditionModifiers[name] =
      kind === modifierKindState
        ? [canonicalStateModifierNames[rank], kind, rank, stateModifierSelectors[rank]]
        : kind === modifierKindMedia
          ? [name, kind, rank, mediaQueries[name]]
          : kind === modifierKindPlatform
            ? [name, kind, rank, undefined, undefined, undefined, platformMatches(name)]
            : [name, kind, rank]
  }
  const resolveCondition = (authored: string): ConditionModifier | null => {
    const cached = conditionModifiers[authored]
    if (cached !== undefined) return cached
    let result: ConditionModifier | null = null
    const match = /^(group-|@)([\w-]+)(?:\/([\w-]+))?$/.exec(authored)
    if (match) {
      const [, prefix, name, scope] = match
      const code = modifiers[name] || 0
      const rank = code >> 3
      if (prefix === 'group-') {
        if ((code & 7) === modifierKindState && rank < 6) {
          const state = canonicalStateModifierNames[rank]
          result = [
            `group-${state}${scope ? '/' + scope : ''}`,
            5,
            rank,
            stateModifierSelectors[rank],
            scope || 'true',
            state,
          ]
        }
      } else if (
        (code & 7) === modifierKindMedia &&
        isContainerSizeQueryText(mediaQueries[name])
      ) {
        result = [authored, 6, rank, mediaQueries[name], name, scope || '']
      }
    }
    return (conditionModifiers[authored] = result)
  }
  // every border side width reads the one borderWidth group, as css does
  const tokenCategory = (property: string): RuntimeTokenCategory | undefined =>
    config.tokensParsed[property]
      ? property
      : config.tokensParsed.borderWidth &&
          property.startsWith('border') &&
          property.endsWith('Width')
        ? 'borderWidth'
        : getTokenCategoryForProperty(property)
  // transition strings are re-normalized on every render of every animated
  // element; the result only depends on this revision's shorthands
  const normalizedTransitions = new Map<string, string>()
  let atomicSlots: ReturnType<typeof createAtomicSlotCache> | undefined
  let configuredValue: ReturnType<typeof createConfiguredValueResolver> | undefined
  const next: ConfigRevisionState = {
    revision,
    modifiers,
    mediaQueries,
    resolveCondition,
    tokenCategory,
    expandSafeArea: expandSafeAreaValue,
    safeAreaVariable: resolveSafeAreaVariable,
    parseFlatValue,
    get atomicSlots() {
      if (canGenerateCSS) return (atomicSlots ??= createAtomicSlotCache())
    },
    get configuredValue() {
      return (configuredValue ??= createConfiguredValueResolver(next))
    },
    styleStaticConfig: (staticConfig, conf, validStyles, makePiece) =>
      resolveStyleStaticConfig(staticConfig, conf, revision, validStyles, makePiece),
    webStylePiece: process.env.THESTRALUI_TARGET === 'web' ? webStylePiece : undefined,
    propertyKind,
    compositeValue: (property, raw, context, resolve) => {
      const kind = propertyKind(property)
      if (kind < 7) return
      if (kind === 7) {
        const { width, style, color } = classifyBorderComponents(
          raw,
          property === 'outline'
        )
        if (style === 'none' && !color) return 'none'
        const prefix = property === 'outline' ? 'outline' : 'border'
        return [
          width && resolve(context, `${prefix}Width`, width),
          style,
          color && resolve(context, `${prefix}Color`, color),
        ]
          .filter(Boolean)
          .join(' ')
      }
      // a one-component shorthand (margin="4px") has nothing to distribute;
      // the split is on whitespace, so without any there is nothing to match out
      if (!/\s/.test(raw)) return
      const parts = splitComponents(raw)
      if (parts.length > 1) {
        let value = ''
        for (const part of parts) {
          value += `${value ? ' ' : ''}${resolve(context, property, part)}`
        }
        return value
      }
    },
    normalizeTransition: (raw) => {
      const known = normalizedTransitions.get(raw)
      if (known !== undefined) return known
      const out = raw.replace(
        /\/\*[\s\S]*?\*\/|(["'])(?:\\.|(?!\1)[^\\])*\1|[A-Za-z_][\w-]*/g,
        (authored, quote, offset) => {
          if (
            quote ||
            raw.charCodeAt(offset + authored.length) === 40 ||
            (raw.charCodeAt(offset - 1) === 45 && raw.charCodeAt(offset - 2) === 45)
          ) {
            return authored
          }
          // the drivers file entries under the same names through
          // canonicalTransitionProperty, so a raw css string and a resolved
          // transition cannot disagree about what `y` or `rotateX` targets
          return canonicalTransitionProperty(
            (config.shorthands as Record<string, string | undefined>)[authored] ||
              authored
          )
        }
      )
      if (normalizedTransitions.size > 2048) normalizedTransitions.clear()
      normalizedTransitions.set(raw, out)
      return out
    },
    embeddedTokens: (raw, resolve) =>
      raw.replace(
        // the alpha suffix matches decimals too, so `$color/0.7` is handed to
        // resolve() whole and rejected as one token. matching only `\d+` split it
        // into `$color/0` plus a stray `.7`, which left the `.7` glued onto the
        // resolved value.
        /\/\*[\s\S]*?\*\/|(["'])(?:\\.|(?!\1)[^\\])*\1|[$A-Za-z_][\w.$-]*(?:\/\d*\.?\d+)?/g,
        (word, quote, offset) => {
          const before = raw.charCodeAt(offset - 1)
          return quote ||
            (word[0] !== '$' &&
              ((before >= 48 && before <= 57) ||
                before === 35 ||
                (before === 45 && raw.charCodeAt(offset - 2) === 45) ||
                raw.charCodeAt(offset + word.length) === 40))
            ? word
            : resolve(word)
        }
      ),
  }

  // a getter above may have synchronously mutated and rebuilt this config.
  // only the build that still owns the captured record may publish.
  if (target[configRevisionSymbol] === captured) {
    target[configRevisionSymbol] = next
  }
  return target[configRevisionSymbol]!
}

export function getConfigRevisionSnapshot(
  config: ThestralUIInternalConfig
): ConfigRevisionSnapshot {
  const state = getConfigRevisionState(config)
  if (state.snapshot) return state.snapshot

  const media = config.media || {}
  const themes = config.themes || {}
  const tokensParsed =
    config.tokensParsed || ({} as ThestralUIInternalConfig['tokensParsed'])
  const fontsParsed = config.fontsParsed || {}
  const shorthands: Record<string, string> = config.shorthands || {}
  const sections: Record<ConfigRevisionPart, string[]> = {
    media: [],
    themeNames: [],
    themeVariables: [],
    tokens: [],
    fonts: [],
    shorthands: [],
  }
  for (const name of Object.keys(media).sort()) {
    sections.media.push(`m:${name}=${mediaObjectToString(media[name])}`)
  }
  const themeNames = Object.keys(themes).sort()
  sections.themeNames.push(`t:${themeNames.join(',')}`)
  const themeKeys = new Set<string>()
  for (const name of themeNames) {
    for (const key of Object.keys(themes[name] || {})) themeKeys.add(key)
  }
  sections.themeVariables.push(`v:${[...themeKeys].sort().join(',')}`)
  for (const category of Object.keys(tokensParsed).sort()) {
    const tokens = tokensParsed[category]
    sections.tokens.push(
      `${category}:${tokens ? Object.keys(tokens).sort().join(',') : ''}`
    )
  }
  for (const family of Object.keys(fontsParsed).sort()) {
    const font = fontsParsed[family]
    sections.fonts.push(`f:${family}=${font ? Object.keys(font).sort().join(',') : ''}`)
  }
  sections.shorthands.push(
    `s:${Object.keys(shorthands)
      .sort()
      .map((key) => `${key}>${shorthands[key]}`)
      .join(',')}`
  )

  const snapshot: ConfigRevisionSnapshot = {
    revision: simpleHash(Object.values(sections).flat().join('|'), 'strict') || '0',
    parts: Object.fromEntries(
      Object.entries(sections).map(([name, values]) => [
        name,
        simpleHash(values.join('|'), 'strict') || '0',
      ])
    ) as Record<ConfigRevisionPart, string>,
  }
  if ((config as ConfigWithRevision)[configRevisionSymbol] === state) {
    state.snapshot = snapshot
  }
  return snapshot
}
