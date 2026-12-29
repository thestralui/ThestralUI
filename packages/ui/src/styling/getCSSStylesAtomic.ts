/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */

import {
  cssShorthandLonghands,
  type StyleObject,
  StyleObjectIdentifier,
  StyleObjectRules,
  simpleHash,
} from './helpers'
import { compositionRule, atomicRule } from '../../../core/src/style/to-css/atomicRules'
import { getConfigMaybe } from './config'
import type { GetStyleState, ViewStyleObject } from './types/types'
import { getConfigRevisionState } from './grammarConfig'
import { shouldInsertStyleRules, updateRules } from '../runtime/ports/styleOutput'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'
import { styleToCSS } from './styleToCSS'
import { transformsToString } from './transformsToString'
export { styleToCSS } from './styleToCSS'
import {
  canGenerateCSS,
  createAtomicSlotCache,
  getShortProp,
  type DirectAtomicState,
  type AtomicSlotEntry,
  type SlotIdentity,
} from '../runtime/atomicSlotCache'
export type { AtomicSlotEntry, SlotIdentity } from '../runtime/atomicSlotCache'

function normalizeAtomicValue(value: any, property: string) {
  return normalizeValueWithProperty(
    property === 'transform' && Array.isArray(value) ? transformsToString(value) : value,
    property
  )
}

export function registerAtomicSlot(
  state: DirectAtomicState & GetStyleState,
  atomicKey: string,
  entries: readonly AtomicSlotEntry[]
) {
  getConfigRevisionState(state.conf).atomicSlots?.register(
    state,
    atomicKey,
    entries,
    normalizeAtomicValue
  )
}

function queueDirectStyle(state: GetStyleState, style: StyleObject, snapshot = false) {
  const identifier = style[StyleObjectIdentifier]
  if (!shouldInsertStyleRules(identifier)) return
  if (snapshot) style[StyleObjectRules] = style[StyleObjectRules].slice()
  updateRules(identifier, style[StyleObjectRules])
  state.flatRulesToInsert![identifier] = style
}

export function flushDirectStyles(state: GetStyleState, clear = false) {
  const direct = state as DirectAtomicState
  const atomics = direct.flatAtomics
  if (canGenerateCSS && atomics) {
    for (const style of atomics.values()) queueDirectStyle(state, style, true)
  }
  if (clear) direct.flatAtomics = undefined
}

export function addComposition(state: GetStyleState, property: 'translate' | 'scale') {
  if (!canGenerateCSS || state.classNames[property]) return
  const { identifier, rules, value } = compositionRule(property)
  queueDirectStyle(state, [property, value, identifier, undefined, rules])
  state.classNames[property] = identifier
}

export function getCSSStylesAtomic(style: ViewStyleObject) {
  if (process.env.THESTRALUI_RUNTIME === 'island') return []
  styleToCSS(style)
  const out: StyleObject[] = []
  for (const key in style) {
    if (key === '$$css') continue
    const val = style[key as keyof ViewStyleObject]
    const so = getStyleObject(val, key)
    if (so) {
      out.push(so)
    }
  }
  return out
}

export function getCSSStyleAtomic(
  key: string,
  val: any,
  condition = '',
  wrappers?: readonly string[],
  identity?: string,
  direct = false,
  identityKey = key,
  classRepetitions = 1
): StyleObject | undefined {
  if (process.env.THESTRALUI_RUNTIME === 'island') return
  return getStyleObject(
    val,
    key,
    condition,
    wrappers,
    identity,
    direct,
    identityKey,
    classRepetitions
  )
}

const getStyleObject = (
  val: any,
  key: string,
  condition = '',
  wrappers?: readonly string[],
  identity?: string,
  direct: boolean | 2 = false,
  identityKey = key,
  classRepetitions = 1
): StyleObject | undefined => {
  if (val == null) return
  const value = normalizeAtomicValue(val, key)
  const rawValue = typeof value === 'string' ? value : `${value}`
  const hash = simpleHash(identity ?? rawValue, direct ? 'strict' : 10) || '0'
  const shortProp = direct
    ? getShortProp(identityKey)
    : getConfigMaybe()?.inverseShorthands[key] || key
  return atomicRule(
    key,
    value,
    shortProp,
    hash,
    condition,
    wrappers,
    direct,
    classRepetitions,
    key in cssShorthandLonghands
  )
}
// Standalone compiler calls can precede configuration. Component renders use
// the cache belonging to their own config and its current revision.
let standaloneSlots: ReturnType<typeof createAtomicSlotCache> | undefined

export function buildAtomicSlotCSS(
  atomicKey: string,
  entries: readonly AtomicSlotEntry[],
  signature: string
): SlotIdentity | undefined {
  if (process.env.THESTRALUI_RUNTIME === 'island') return
  const conf = getConfigMaybe()
  const slots = conf
    ? getConfigRevisionState(conf).atomicSlots
    : (standaloneSlots ??= createAtomicSlotCache())
  return slots?.buildAtomicSlotCSS(atomicKey, entries, signature)
}
