// leaf subpath on purpose: the barrel pulls in the transition parser, which
// belongs to drivers and the compiler, not to every app that imports core
import { canonicalTransitionProperty } from '@thestralui/core/motion/propertyNames'
import { platformMatches } from '../runtime/environment'
import { simpleHash } from './helpers'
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
} from '../runtime/grammar'
import type { GetStyleState, StaticConfig, ThestralUIInternalConfig } from './types/types'
import {
  propertyKind,
  compositeValue,
  embeddedTokens,
  normalizeTransition,
} from '@thestralui/core/style/expand/compound'
import { stylePropsUnitless } from './helpers'
import { resolveVariableValue } from './resolveVariableValue'
import type { MakeStylePiece } from './style'
import { resolveStyleStaticConfig } from './styleStaticConfigCore'
import type { StyleStaticConfig } from './styleStaticConfig'
import { styleSlot, webStyleProperty } from '@thestralui/core/style/resolve/styleSlot'
import { getConfigRevisionState, type ConfigWithRevision } from './configRevisionState'
export { getConfigRevisionState } from './configRevisionState'
import { conditionFromKey } from './styleCondition'
import { createConfiguredValueResolver } from './configuredValue'
import { canGenerateCSS, createAtomicSlotCache } from '../runtime/atomicSlotCache'
import { mediaObjectToString } from './media/mediaObjectToString'
import {
  configuredTokenCategory,
  type RuntimeTokenCategory,
} from '@thestralui/core/style/vocabulary/runtimeTokens'
import { expandSafeAreaValue } from '../runtime/ports/resolveSafeArea'
import { resolveSafeAreaVariable } from '../runtime/ports/resolveSafeAreaVariable'
import {
  appendConditionCSS,
  resolveConditionText,
  type Condition,
  type ConditionModifier,
} from '@thestralui/core/style/resolve/conditions'
import {
  recordContribution,
  writeStyleSlot,
  resolveStyleSlots,
} from '@thestralui/core/style/resolve/precedence'
import { webFlex, webShadow, writeWebTransform } from './webStyleValues'
import { mediaKeyMatch } from './media/mediaState'
import { warnOnce } from '../runtime/warnOnce'
import { compileConditionModifiers } from '@thestralui/core/style/config/conditionModifiers'
import { parseNativeTransform } from '@thestralui/core/style/to-native/parseNativeTransform'
import { webStyleValue } from '@thestralui/core/style/to-css/values'
import {
  revisionSnapshot,
  type ConfigRevisionSnapshot,
} from '@thestralui/core/style/config/revision'
export type {
  ConfigRevisionParts,
  ConfigRevisionSnapshot,
} from '@thestralui/core/style/config/revision'

const isProd = process.env.NODE_ENV === 'production'

function warnGroup(containerName: string, size: string) {
  warnOnce(
    `group-container:${containerName}`,
    `@${size}/${containerName}: targets group="${containerName}", but groups no longer establish query containers. Add container="${containerName}" to that group.`
  )
}

const webStylePiece = {
  webFlex,
  webShadow,
  writeWebTransform,
  resolveStyleSlots,
  styleSlot,
  webStyleProperty,
  addTransformValue,
  finalizeTransformAccumulator,
  normalizeValue: (value: any, property: string) =>
    webStyleValue(value, property, stylePropsUnitless),
  condition: conditionFromKey,
  resolveVariableValue,
}

export interface ConfigRevisionState {
  transitions?: WeakMap<
    object,
    Map<string, import('@thestralui/core/motion/resolveTransition').ResolvedTransition>
  >
  componentStyles?: WeakMap<StaticConfig, StyleStaticConfig>
  revision: number
  modifiers: CompiledModifierVocabulary
  mediaQueries: Readonly<Record<string, string>>
  resolveCondition(name: string): ConditionModifier | null
  resolveConditionText(state: GetStyleState, condition: Condition, text: string): void
  recordContribution: typeof recordContribution
  writeStyleSlot: typeof writeStyleSlot
  tokenCategory(property: string): RuntimeTokenCategory | undefined
  expandSafeArea: typeof expandSafeAreaValue
  safeAreaVariable: typeof resolveSafeAreaVariable
  atomicSlots?: ReturnType<typeof createAtomicSlotCache>
  configuredValue: ReturnType<typeof createConfiguredValueResolver>
  parseFlatValue: typeof parseFlatValue
  parseNativeTransform: typeof parseNativeTransform
  styleStaticConfig(
    staticConfig: StaticConfig,
    conf: ThestralUIInternalConfig,
    validStyles: Readonly<Record<string, boolean>>,
    makePiece: MakeStylePiece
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
  const { conditionModifiers, resolveScopedCondition } = compileConditionModifiers(
    modifiers,
    mediaQueries,
    {
      canonicalStateModifierNames,
      stateModifierSelectors,
      modifierKindState,
      modifierKindMedia,
      modifierKindPlatform,
      platformMatches,
      isContainerSizeQueryText,
    }
  )
  const resolveCondition = (authored: string): ConditionModifier | null => {
    const cached = conditionModifiers[authored]
    if (cached !== undefined) return cached
    return (conditionModifiers[authored] = resolveScopedCondition(authored))
  }
  const conditionInputs = {
    resolve: (_: GetStyleState, authored: string) => resolveCondition(authored),
    mediaKeyMatch,
    get native() {
      return process.env.THESTRALUI_TARGET === 'native'
    },
    get css() {
      return process.env.THESTRALUI_TARGET === 'web' &&
        process.env.THESTRALUI_RUNTIME !== 'island'
        ? appendConditionCSS
        : undefined
    },
    get debug() {
      return !isProd && process.env.NODE_ENV !== 'production'
    },
    get warnGroup() {
      return !isProd && process.env.NODE_ENV === 'development' ? warnGroup : undefined
    },
  }
  // transition strings are re-normalized on every render of every animated
  // element; the result only depends on this revision's shorthands
  const normalizedTransitions = new Map<string, string>()
  let staticStyles: WeakMap<StaticConfig, StyleStaticConfig> | undefined
  let atomicSlots: ReturnType<typeof createAtomicSlotCache> | undefined
  let configuredValue: ReturnType<typeof createConfiguredValueResolver> | undefined
  const next: ConfigRevisionState = {
    revision,
    modifiers,
    mediaQueries,
    resolveCondition,
    resolveConditionText: (state, condition, text) =>
      resolveConditionText(conditionInputs, state, condition, text),
    recordContribution,
    writeStyleSlot,
    tokenCategory: (property) => configuredTokenCategory(config, property),
    // A second evaluator may see the shared config before its own host is installed.
    expandSafeArea: expandSafeAreaValue ?? previous?.expandSafeArea,
    safeAreaVariable: resolveSafeAreaVariable ?? previous?.safeAreaVariable,
    parseFlatValue,
    parseNativeTransform,
    get atomicSlots() {
      if (canGenerateCSS) return (atomicSlots ??= createAtomicSlotCache())
    },
    get configuredValue() {
      return (configuredValue ??= createConfiguredValueResolver(next))
    },
    styleStaticConfig: (staticConfig, conf, validStyles, makePiece) =>
      resolveStyleStaticConfig(
        staticConfig,
        conf,
        (staticStyles ??= new WeakMap()),
        validStyles,
        makePiece
      ),
    webStylePiece: process.env.THESTRALUI_TARGET === 'web' ? webStylePiece : undefined,
    propertyKind,
    compositeValue,
    normalizeTransition: (raw) => {
      const known = normalizedTransitions.get(raw)
      if (known !== undefined) return known
      const out = normalizeTransition(raw, config.shorthands, canonicalTransitionProperty)
      if (normalizedTransitions.size > 2048) normalizedTransitions.clear()
      normalizedTransitions.set(raw, out)
      return out
    },
    embeddedTokens,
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

  const snapshot = revisionSnapshot(config, simpleHash)
  if ((config as ConfigWithRevision)[configRevisionSymbol] === state) {
    state.snapshot = snapshot
  }
  return snapshot
}
