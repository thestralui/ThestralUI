/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
import { simpleHash, type StyleObject } from '@thestralui/helpers'
import type { GetStyleState } from '../types'

// outputCSS owns only config rules, so a compiled build keeps runtime CSS. a
// zero-runtime island is the one component runtime whose artifact holds every
// provable rule: unproven values render inline and nothing is generated here
export const canGenerateCSS =
  process.env.THESTRALUI_TARGET === 'web' && process.env.THESTRALUI_RUNTIME !== 'island'

export type DirectAtomicState = GetStyleState & {
  flatAtomics?: Map<string, StyleObject>
}

export type AtomicSlotEntry = [
  property: string,
  value: any,
  condition: number,
  identity: string,
  selector: string,
  wrappers: readonly string[] | undefined,
  original?: any,
  flags?: number,
  lifecycle?: boolean,
  baseVariant?: boolean,
]

export type SlotIdentity = [
  identifier: string,
  rules: string[],
  value: any,
  styleObject?: unknown,
]

function directStyleSignature(property: string, value: unknown, conditionKey = '') {
  return '\u001f' + property + '\u001f' + conditionKey + '\u001e' + String(value)
}

export function getShortProp(key: string) {
  const initials = key.match(/^[a-z]|[A-Z]|-[a-z]/g)
  return initials?.join('').replace(/-/g, '').toLowerCase() || 'x'
}

export function createAtomicSlotCache() {
  if (process.env.THESTRALUI_RUNTIME === 'island') return

  // atomic key -> signature -> identity. two levels so a pass never builds and
  // hashes one long combined key per slot
  const slotIdentities = new Map<string, Map<string, SlotIdentity>>()
  let slotIdentityCount = 0

  function sharedProperty(entries: readonly AtomicSlotEntry[]) {
    const name = entries[0][0]
    for (let index = 1; index < entries.length; index++) {
      if (entries[index][0] !== name) return
    }
    return name
  }

  function buildAtomicSlotCSS(
    atomicKey: string,
    entries: readonly AtomicSlotEntry[],
    signature: string
  ): SlotIdentity {
    let bySignature = slotIdentities.get(atomicKey)
    if (!bySignature) slotIdentities.set(atomicKey, (bySignature = new Map()))
    const known = bySignature.get(signature)
    if (known) return known

    const hash = simpleHash(signature, 'strict') || '0'
    const shortProp = getShortProp(atomicKey)
    let identifier = `_${shortProp}-${hash}`
    if (atomicKey === 'pointerEvents' && entries.length === 1 && !entries[0][2]) {
      const value = entries[0][1]
      if (value === 'box-none') identifier = '_pe-boxnone'
      else if (value === 'box-only') identifier = '_pe-boxonly'
    }

    const rules: string[] = []
    let startingOpacity = ''
    let lastValue: any
    const layered = sharedProperty(entries) === undefined
    for (const entry of entries) {
      const value = entry[1]
      lastValue = value
      const entryRules = createAtomicRules(
        identifier,
        entry[0],
        value,
        entry[4],
        entry[5],
        2,
        Math.max(
          layered ? 1 + (entry[7]! >> 5) : 1,
          atomicKey === 'containerName' || atomicKey === 'containerType' ? 2 : 1
        )
      )
      rules.push(...entryRules)
      if (entry[0] === 'opacity' && entry[2] & 4) {
        // The browser releases a starting style even if hydration never runs.
        // Match the animated host itself, never every child of a provider.
        for (const rule of entryRules) {
          const initial = rule.replace(
            ':where(.t_unmounted, .t_unmounted *)',
            '.t_ssr_enter'
          )
          if (initial !== rule) startingOpacity += initial
        }
      }
    }
    if (startingOpacity) {
      // A keyboard user reaching the host before hydration must immediately
      // see the focused control, even during a long delay or fade.
      rules.push(`.${identifier}.t_ssr_enter:focus-within{transition:none!important}`)
      rules.push(`@starting-style {${startingOpacity}}`)
    }

    const built: SlotIdentity = [identifier, rules, lastValue]
    if (slotIdentityCount > 10_000) {
      slotIdentities.clear()
      slotIdentityCount = 0
      slotIdentities.set(atomicKey, (bySignature = new Map()))
    }
    slotIdentityCount++
    bySignature.set(signature, built)
    return built
  }

  function register(
    state: DirectAtomicState,
    atomicKey: string,
    entries: readonly AtomicSlotEntry[],
    normalize: (value: any, property: string) => any
  ) {
    let signature = ''
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index]
      entry[1] = normalize(entry[1], entry[0])
      signature += directStyleSignature(
        entry[0],
        entry[1],
        `${entry[3]}\u001d${entry[7]! >> 5}`
      )
    }
    const built = buildAtomicSlotCSS(atomicKey, entries, signature)
    const styleObject = (built[3] ||= [
      sharedProperty(entries) ?? atomicKey,
      built[2],
      built[0],
      undefined,
      built[1],
    ]) as StyleObject
    ;(state.flatAtomics ||= new Map()).set(atomicKey, styleObject)
    state.classNames[atomicKey] = built[0]
  }

  return { buildAtomicSlotCSS, register }
}

const hcache: Record<string, string> = Object.create(null)
const toHyphenLower = (match: string) => `-${match.toLowerCase()}`
const hyphenateStyleName = (key: string) => {
  if (key in hcache) return hcache[key]
  const val = key.replace(/[A-Z]/g, toHyphenLower).replace(/^ms-/, '-ms-')
  hcache[key] = val
  return val
}

function declaration(key: string, value: any, important = false) {
  return `${hyphenateStyleName(key)}:${value}${important ? ' !important' : ''};`
}

export function createAtomicRules(
  identifier: string,
  property: string,
  value: any,
  condition = '',
  wrappers?: readonly string[],
  direct: boolean | 2 = false,
  classRepetitions = 1
): string[] {
  if (process.env.THESTRALUI_RUNTIME === 'island') return []

  let selector = `.${identifier}`.repeat(classRepetitions) + condition
  let body: string
  let childRule: string | undefined
  switch (property) {
    case 'placeholderTextColor':
      selector += '::placeholder'
      body = declaration('color', value) + declaration('opacity', 1)
      break
    case 'selectionColor':
      selector += '::selection'
      body = declaration('backgroundColor', value)
      break
    case 'cursorColor':
    case 'selectionHandleColor':
      body = declaration('caretColor', value)
      break
    case 'backgroundClip':
    case 'userSelect': {
      const webkitProperty = `Webkit${property[0].toUpperCase()}${property.slice(1)}`
      body = declaration(property, value) + declaration(webkitProperty, value)
      break
    }
    case 'pointerEvents': {
      const subject = value === 'none' || value === 'box-none' ? 'none' : 'auto'
      if (direct) {
        const children = value === 'none' || value === 'box-only' ? 'none' : 'auto'
        body = `pointer-events:${subject}`
        childRule =
          value === 'box-only'
            ? `${selector} *{pointer-events:none!important}`
            : `:where(${selector})>*{pointer-events:${children}}`
      } else {
        body = declaration(
          property,
          value === 'box-only' || value === 'box-none' ? subject : value,
          true
        )
      }
      break
    }
    default: {
      // A host reset can unset every layered button property. Protect the
      // keyboard ring's authored stroke while leaving its size and ink open
      // to application CSS.
      const focusStroke =
        property === 'outlineStyle' && condition.includes(':focus-visible')
      body = declaration(property, value, focusStroke)
      if (direct) body = body.slice(0, -1)
    }
  }

  // A custom keyboard action has no browser :active state. Give its
  // key-down state the same declarations and cascade weight.
  if (condition.includes(':where(:active)')) {
    selector += ',' + selector.replace(':where(:active)', ':where([data-press-key])')
  }
  const rules = [`${selector}{${body}}`]
  if (childRule) rules.push(childRule)
  if (wrappers) {
    for (let index = wrappers.length - 1; index >= 0; index--) {
      for (let i = 0; i < rules.length; i++) {
        rules[i] = `${wrappers[index]} {${rules[i]}}`
      }
    }
  }
  return rules
}
