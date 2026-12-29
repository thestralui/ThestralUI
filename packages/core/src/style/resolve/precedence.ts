import {
  type Condition,
  conditionKey,
  conditionValue,
  conditionSelector,
  conditionWrappers,
} from './conditions'
import { styleSlot } from './styleSlot'
import type { AtomicSlotEntry } from '../to-css/atomicRules'
type GenericProps = Record<string, any>

// layers merge in order (defaults, styled context, the caller's props), so key
// order in the result follows that order. one rule for every layer: an
// undefined value never replaces what a lower layer set (React defaultProps
// semantics); it lands only when nothing set the key, which keeps `key in
// props` true for a caller who passed the key.
const mergeLayer = (out: GenericProps, layer: object) => {
  for (const key in layer) {
    const value = (layer as Record<string, unknown>)[key]
    if (value === undefined && key in out) continue
    out[key] = value
  }
}

export const mergeProps = (defaultProps: object, props: object) => {
  const out: GenericProps = {}
  mergeLayer(out, defaultProps)
  mergeLayer(out, props)
  return out
}

// same merge with a styled-context layer between defaults and props. also
// reports which context keys the caller's props overrode, in prop order, so
// the component can stop publishing those to its own descendants.
export const mergeComponentProps = (
  web: boolean,
  defaultProps: object | null | undefined,
  contextProps: object | null | undefined,
  props: object
) => {
  let overriddenContext: GenericProps | null = null

  if (!defaultProps && !contextProps) {
    return [props, overriddenContext] as const
  }

  const out: GenericProps = {}
  if (defaultProps) mergeLayer(out, defaultProps)
  // A button's non-submitting type belongs to its built-in host. Reserve
  // the keys in order, then supply both only if no other host was chosen.
  const defaultButton = web && out.render === 'button' && out.type === 'button'
  if (defaultButton) out.render = out.type = undefined
  if (contextProps) {
    // undefined context defaults declare a key without overriding styled values.
    for (const key in contextProps) {
      const value = (contextProps as Record<string, unknown>)[key]
      if (value !== undefined) out[key] = value
    }
  }

  for (const key in props) {
    const value = (props as Record<string, unknown>)[key]
    if (value === undefined && key in out) continue
    out[key] = value
    if (contextProps && key in contextProps) {
      overriddenContext ||= {}
      overriddenContext[key] = value
    }
  }

  if (defaultButton && out.render === undefined) {
    out.render = 'button'
    if (out.type === undefined) out.type = 'button'
  }

  // Both renderers give role priority over accessibilityRole. The caller's
  // explicit role still wins over either spelling inherited from defaults.
  const caller = props as GenericProps
  if (caller.accessibilityRole != null && caller.role == null) delete out.role
  return [out, overriddenContext] as const
}

export const sourceLayerStyle = 4

export const recordInline = 1

export const recordCSS = 16

export const recordDefault = 8

export function writeStyleSlot(
  slots: Map<string, AtomicSlotEntry[]>,
  slot: string,
  source: AtomicSlotEntry,
  sourceLayer: number
) {
  let list = slots.get(slot)
  if (!list) slots.set(slot, (list = []))
  const flags = source[7]! & 31
  const identity = source[3]
  const condition = source[2]
  for (let index = 0; index < list.length; index++) {
    const entry = list[index]
    const entryFlags = entry[7]! & 31
    if (
      (entryFlags & (recordInline | recordCSS)) !==
      (flags & (recordInline | recordCSS))
    ) {
      // a piece landing after a plain style value replaces its inline record
      if (
        sourceLayer === sourceLayerStyle &&
        entry[7]! >> 5 === sourceLayerStyle &&
        entry[0] === source[0] &&
        !condition &&
        !entry[2]
      ) {
        list.splice(index--, 1)
      }
      continue
    }
    if (entry[0] !== source[0]) continue
    if (flags & recordDefault) {
      if (!(entryFlags & recordDefault) && (!entry[2] || entry[3] === identity)) return
    } else if (entryFlags & recordDefault && (!condition || entry[3] === identity)) {
      list.splice(index--, 1)
      continue
    }
    if (entry[3] === identity) {
      list.splice(index, 1)
      break
    }
  }
  source[7] = flags | (sourceLayer << 5)
  list.push(source)
}

export const recordNormalize = 2
export const recordRetract = 4

export function recordContribution(
  slots: Map<string, AtomicSlotEntry[]>,
  property: string,
  value: any,
  cursor: Condition | null,
  original: any,
  flags: number,
  conditionOverride: number,
  sourceLayer: number,
  variantOutput: boolean | undefined,
  inline: boolean | undefined,
  native: boolean,
  canGenerateCSS: boolean,
  classes: boolean | undefined
) {
  const condition =
    conditionOverride !== -1 ? conditionOverride : cursor ? cursor[conditionValue] : 0
  const identity = cursor ? cursor[conditionKey] : ''
  if (native && value === 'unset' && identity !== '') {
    // a conditional unset means the platform default while the clause is
    // active. native has no `unset` keyword, so retract the key instead of
    // writing a string react native rejects. the record keeps its identity,
    // so it still overrides the earlier clause and loses to a later one
    value = undefined
    original = undefined
    flags |= recordRetract
  }
  if (inline) flags |= recordInline
  // css records share a slot per shorthand group so one class covers the
  // group; an inline record keeps its own property slot because the emitter
  // merges exactly one inline winner per slot
  const cssSlot =
    canGenerateCSS && (classes || flags & recordCSS)
      ? styleSlot(property)
      : property.startsWith('transition')
        ? 'transition'
        : property
  const slot = flags & recordInline && cssSlot !== property ? property : cssSlot
  let list = slots.get(slot)
  if (!list) slots.set(slot, (list = []))
  // a style array is last-wins per property even across a piece (a class) and
  // a plain value (inline), which otherwise never meet
  if (sourceLayer === sourceLayerStyle && !condition) {
    const other =
      slot === cssSlot ? list : slots.get(flags & recordInline ? cssSlot : property)
    if (other) {
      for (let index = 0; index < other.length; index++) {
        const entry = other[index]
        const entryFlags = entry[7]!
        if (
          entry[0] === property &&
          !entry[2] &&
          entryFlags >> 5 === sourceLayerStyle &&
          (entryFlags & (recordInline | recordCSS)) !==
            (flags & (recordInline | recordCSS))
        ) {
          other.splice(index--, 1)
        }
      }
    }
  }
  writeStyleSlot(
    slots,
    slot,
    [
      property,
      value,
      condition,
      identity,
      cursor ? cursor[conditionSelector] : '',
      cursor ? cursor[conditionWrappers] : undefined,
      original,
      flags,
      undefined,
      !sourceLayer && variantOutput,
    ],
    sourceLayer
  )
}

// An active clause replaces an equally important earlier clause.
function inlinePriority(entry: AtomicSlotEntry) {
  const condition = entry[2]
  return !condition ? 0 : condition & 1 ? Math.floor(condition / 256) : -1
}

// Native and prebuilt island renderers never write CSS records. Keep the
// cascade sorter and the class registration callback out of those bundles.
export function resolveInlineStyleSlots(
  slots: Map<string, AtomicSlotEntry[]>,
  inline: (winner: AtomicSlotEntry) => void
) {
  for (const entries of slots.values()) {
    let winner: AtomicSlotEntry | undefined
    let importance = 0
    for (const entry of entries) {
      const next = inlinePriority(entry)
      if (next >= importance) {
        importance = next
        winner = entry
      }
    }
    if (winner) inline(winner)
  }
}

// Select the winning inline value and keep CSS records in cascade order.
// The caller owns insertion, style mutation and any frame-level capture.
export function resolveStyleSlots<State>(
  slots: Map<string, AtomicSlotEntry[]>,
  classes: boolean | undefined,
  capture: Map<string, AtomicSlotEntry[]> | undefined,
  state: State,
  register: (state: State, property: string, entries: AtomicSlotEntry[]) => void,
  inline: (winner: AtomicSlotEntry) => void
) {
  for (const [property, entries] of slots) {
    let cssEntries: AtomicSlotEntry[] | undefined
    let inlineWinner: AtomicSlotEntry | undefined
    let importance = 0
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index]
      const flags = entry[7]!
      if (flags & recordCSS || (classes && !(flags & recordInline))) {
        cssEntries ||= []
        const precedence = entry[2] ? Math.floor(entry[2] / 256) : -1
        const layer = flags >> 5
        let index = cssEntries.length
        while (index > 0) {
          const before = cssEntries[index - 1]
          const beforeLayer = before[7]! >> 5
          if (
            beforeLayer < layer ||
            (beforeLayer === layer &&
              (before[2] ? Math.floor(before[2] / 256) : -1) <= precedence)
          ) {
            break
          }
          index--
        }
        if (index === cssEntries.length) cssEntries.push(entry)
        else cssEntries.splice(index, 0, entry)
      } else {
        const next = inlinePriority(entry)
        if (next >= importance) {
          importance = next
          inlineWinner = entry
        }
      }
    }
    if (cssEntries) {
      register(state, property, cssEntries)
      if (capture) {
        // flagged css so the receiving frame keeps them as classes even when
        // it renders its own styles inline
        for (const entry of cssEntries) {
          entry[7] = entry[7]! | recordCSS
          if (!(entry[2] & 12)) continue
          for (const sibling of cssEntries) {
            if (sibling[0] === entry[0]) sibling[8] = true
          }
        }
        capture.set(property, cssEntries)
      }
    }
    if (inlineWinner) inline(inlineWinner)
  }
}

export function claimStyleLayer<State>(
  layers: Map<string, number>,
  slots: Map<string, AtomicSlotEntry[]> | undefined,
  layer: number,
  variantOutput: boolean | undefined,
  property: string,
  conditional: boolean,
  web: boolean,
  state: State,
  clear: (state: State, property: string) => void
) {
  const previous = layers.get(property)
  if (!layer && !conditional && !variantOutput) {
    // a later authored base replaces the default variant's entire output for
    // this property, including its responsive clauses. direct clauses retain
    // their own slots, so a conditional-only override still keeps the base.
    const entries = slots?.get(web ? styleSlot(property) : property)
    if (entries) {
      for (let index = entries.length; index--; ) {
        if (entries[index][0] === property && entries[index][9]) entries.splice(index, 1)
      }
    }
  }
  if (previous! > layer) return false
  // a conditional contribution retains the lower tier's base and ownership.
  // comparisons with an absent previous layer are false.
  if (conditional && previous !== layer) return true
  if (previous! < layer) clear(state, property)
  layers.set(property, layer)
  return true
}

export function styleGroup(property: string, propertyKind: number) {
  return property.startsWith('transition')
    ? 'transition'
    : propertyKind > 0 && propertyKind < 5
      ? 'boxShadow'
      : propertyKind === 6
        ? 'textShadow'
        : propertyKind === 5
          ? 'transform'
          : property
}
export function clearStyleSlot(
  slots: Map<string, AtomicSlotEntry[]>,
  atomicKey: string,
  slot: string
) {
  // a slot groups related properties under one atomic class. clearing a
  // longhand removes only its records, and so does clearing `flex`, which
  // shares its slot with flexDirection and flexWrap: <XStack flex={undefined} />
  // keeps the styled row
  if (slot !== atomicKey || atomicKey === 'flex') {
    const entries = slots.get(slot)
    if (entries) {
      for (let index = entries.length; index--; ) {
        if (entries[index][0] === atomicKey) entries.splice(index, 1)
      }
      if (!entries.length) slots.delete(slot)
    }
  }
  if (atomicKey !== 'flex') slots.delete(atomicKey)
}
