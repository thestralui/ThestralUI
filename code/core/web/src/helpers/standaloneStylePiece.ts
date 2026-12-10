import { isClient } from '@thestralui/constants'
import { flushDirectStyles } from './getCSSStylesAtomic'
import { webFlex, webShadow, writeWebTransform } from './webStyleValues'
import { insertStyleRules } from './insertStyleRule'
import { getConfig, getConfigMaybe } from '../config'
import { setStandaloneStyleCompiler } from '../style'
import { stylePieceSymbol } from '../types'
import type { StylePiece, TextStyle, ThemeParsed } from '../types'
import type { AtomicSlotEntry, DirectAtomicState } from './atomicSlotCache'
import { getConfigRevisionState } from './grammarConfig'
import { getMedia } from './mediaState'
import { normalizeColor } from './normalizeColor'
import { isVariable } from './resolveVariableValue'
import type { Condition } from './styleCondition'

const canGenerateCSS =
  process.env.THESTRALUI_TARGET === 'web' && process.env.THESTRALUI_RUNTIME !== 'island'

function serializeTransform(
  value: any,
  normalize: (value: any, property: string) => any
) {
  return Array.isArray(value)
    ? value
        .map((part) => {
          const key = Object.keys(part)[0]
          return `${key}(${normalize(part[key], key)})`
        })
        .join(' ')
    : value
}

const compiled = new WeakSet<StylePiece>()
if (canGenerateCSS)
  setStandaloneStyleCompiler((piece) => {
    if (getConfigMaybe()) resolveStandaloneStylePiece(piece)
  })

// A bare hook can receive a piece produced by the compiler or by another
// module before the configuration was installed. Its state has no host props,
// variants, animation driver, lifecycle transitions or inherited style tiers.
export function resolveStandaloneStylePiece(
  piece: StylePiece,
  theme?: ThemeParsed,
  themeName?: string
): TextStyle {
  const conf = getConfig()
  if (canGenerateCSS) {
    if (compiled.has(piece)) return {}
    themeName = Object.keys(conf.themes)[0] || ''
    theme = conf.themes[themeName]
  }
  const grammar = getConfigRevisionState(conf)
  const web = grammar.webStylePiece!
  const data = piece[stylePieceSymbol]
  const definition: Record<string, any> = data.styleObject
  const shorthands: Readonly<Record<string, string>> = conf.shorthands
  const state = {
    conf,
    theme: theme || {},
    flatThemeName: themeName,
    flatShouldDoClasses: canGenerateCSS,
    flatMediaState: getMedia(),
    componentState: {},
    props: definition,
    classNames: {},
    flatRulesToInsert: {},
    styleProps: { resolveValues: canGenerateCSS ? 'variable' : 'value' },
  } as DirectAtomicState
  const slots = new Map<string, AtomicSlotEntry[]>()
  const transforms = new Map<string, any>()
  const shadow: any[] = []
  const textShadow: Record<string, any> = {}
  function write(
    property: string,
    value: any,
    cursor?: Condition | null,
    layer = 4,
    defaultValue = false
  ) {
    if (cursor && !(cursor[0] & (canGenerateCSS ? 2 : 1))) return
    const slot = canGenerateCSS ? web.styleSlot(property) : property
    let list = slots.get(slot)
    if (!list) slots.set(slot, (list = []))
    const identity = cursor?.[2] || ''
    const previous = list.findIndex(
      (entry) => entry[0] === property && entry[3] === identity
    )
    if (previous >= 0) {
      if (defaultValue) return
      list.splice(previous, 1)
    }
    if (value === false) return
    list.push([
      property,
      value,
      cursor?.[0] || 0,
      identity,
      cursor?.[3] || '',
      cursor?.[5],
      undefined,
      layer << 5,
    ])
  }
  function emit(property: string, value: any, cursor?: Condition) {
    if (value == null) return
    property = web.webStyleProperty(property)
    const kind = grammar.propertyKind(property)
    if (value === 'safe') {
      const expanded = grammar.expandSafeArea(property)
      if (expanded) {
        for (const [key, resolved] of expanded) write(key, resolved, cursor)
        return
      }
    }
    if (isVariable(value))
      value = web.resolveVariableValue(property, value, state.styleProps.resolveValues)
    if (typeof value === 'string') {
      if (property === 'transition' || property === 'transitionProperty')
        value = grammar.normalizeTransition(value)
      if (property === 'background' && !/[\s(]/.test(value)) property = 'backgroundColor'
      value =
        (kind >= 7 &&
          grammar.compositeValue(property, value, state, grammar.configuredValue)) ||
        grammar.configuredValue(state, property, value, true)
      if (
        !canGenerateCSS &&
        typeof value === 'string' &&
        value &&
        property !== 'lineHeight'
      ) {
        const number = Number(value.replace(/(?:px|dp)$/, ''))
        if (Number.isFinite(number)) value = number
      }
    }
    if (property === 'backdropFilter') write('WebkitBackdropFilter', value, cursor)
    if (/^border(?:Top|Right|Bottom|Left)?Width$/.test(property))
      write(property.slice(0, -5) + 'Style', 'solid', cursor, 4, true)
    if (kind > 0 && kind < 5) {
      if (!cursor) shadow[kind - 1] = value
      return
    }
    if (kind === 6) {
      if (!cursor) textShadow[property] = value
      return
    }
    if (
      kind === 5 ||
      property === 'transform' ||
      ['rotate', 'x', 'y', 'scale', 'scaleX', 'scaleY'].includes(property)
    ) {
      if (canGenerateCSS && kind !== 5 && property !== 'transform') {
        writeWebTransform(
          state,
          property,
          value,
          cursor || null,
          value,
          false,
          (_state, key, next, condition) => write(key, next, condition)
        )
      } else if (!cursor || cursor[0] & 1) {
        web.addTransformValue(transforms, property, value)
      }
      return
    }
    if (property === 'flex' && typeof value === 'number') {
      value = webFlex(value, conf.settings.styleCompat)
    }
    if (property === 'boxShadow' && !cursor && canGenerateCSS) shadow[4] = true
    write(property, value, cursor)
  }
  for (const authoredKey in definition) {
    const property = shorthands[authoredKey] || authoredKey
    const value = definition[authoredKey]
    const kind = grammar.propertyKind(property)
    const legacy = kind > 0 && kind < 6
    let hasBase = false
    let conditions = 0
    function clause(payload: any, key?: string) {
      const cursor = key ? web.condition(state, key) : undefined
      if (cursor) conditions |= cursor[0]
      else hasBase = true
      emit(property, payload, cursor)
    }
    if (typeof value === 'string') {
      if (legacy && value.includes(':')) continue
      const [segments] = grammar.parseFlatValue(value)
      if (
        property === 'aspectRatio' &&
        segments.length === 10 &&
        [7, 5].every((i) => {
          const side = +value.slice(segments[i], segments[i + 1])
          return side > 0 && Number.isFinite(side)
        })
      ) {
        emit(property, value)
        continue
      }
      for (let i = 0; i < segments.length; i += 5) {
        const flags = segments[i + 4]
        if (!(flags & 2) || segments[i] === segments[i + 1]) continue
        clause(
          value.slice(segments[i], segments[i + 1]),
          flags & 1 ? undefined : value.slice(segments[i + 2], segments[i + 3])
        )
      }
    } else if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      !isVariable(value) &&
      ('default' in value || web.condition(state, Object.keys(value)[0] || '-')[0] & 16)
    ) {
      if (legacy) continue
      if (value.default != null) clause(value.default)
      for (const key in value)
        if (key !== 'default' && value[key] != null) clause(value[key], key)
    } else {
      emit(property, value)
    }
    if (!hasBase && conditions & 12) {
      if (property === 'opacity' || property.startsWith('scale')) emit(property, 1)
      else if (property === 'x' || property === 'y' || property === 'rotate')
        emit(property, property === 'rotate' ? '0deg' : 0)
    }
  }
  const color = normalizeColor(shadow[0], shadow[2])
  if (color && !shadow[4]) {
    write('boxShadow', webShadow(shadow[1], shadow[3], color), null, 3)
  }
  if (textShadow.textShadowColor)
    write(
      'textShadow',
      webShadow(
        textShadow.textShadowOffset,
        textShadow.textShadowRadius,
        textShadow.textShadowColor
      )
    )
  if (transforms.size)
    write(
      'transform',
      serializeTransform(
        web.finalizeTransformAccumulator(transforms),
        web.normalizeValue
      ),
      null,
      3
    )
  const out: Record<string, any> = {}
  for (const [slot, entries] of slots) {
    entries.sort((a, b) => Math.floor(a[2] / 256) - Math.floor(b[2] / 256))
    if (!entries.length) continue
    if (canGenerateCSS)
      grammar.atomicSlots?.register(state, slot, entries, web.normalizeValue)
    else {
      const entry = entries[entries.length - 1]
      out[entry[0]] = entry[1]
    }
  }
  if (canGenerateCSS) {
    Object.assign(data.byKey, state.classNames)
    piece.className = Object.values(state.classNames).join(' ')
    flushDirectStyles(state)
    if (isClient) insertStyleRules(state.flatRulesToInsert!)
    compiled.add(piece)
  }
  return out
}
