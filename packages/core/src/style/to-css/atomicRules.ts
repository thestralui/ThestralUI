/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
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

export function directStyleSignature(
  property: string,
  value: unknown,
  conditionKey = ''
) {
  return '\u001f' + property + '\u001f' + conditionKey + '\u001e' + String(value)
}

export function getShortProp(key: string) {
  const initials = key.match(/^[a-z]|[A-Z]|-[a-z]/g)
  return initials?.join('').replace(/-/g, '').toLowerCase() || 'x'
}

export function sharedProperty(entries: readonly AtomicSlotEntry[]) {
  const name = entries[0][0]
  for (let index = 1; index < entries.length; index++) {
    if (entries[index][0] !== name) return
  }
  return name
}

export function emitAtomicSlot(
  atomicKey: string,
  entries: readonly AtomicSlotEntry[],
  hash: string
): SlotIdentity {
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

  return [identifier, rules, lastValue]
}

const toHyphenLower = (match: string) => `-${match.toLowerCase()}`
const hyphenateStyleName = (key: string) => {
  const val = key.replace(/[A-Z]/g, toHyphenLower).replace(/^ms-/, '-ms-')
  return val
}

function declaration(key: string, value: any, important = false) {
  return `${hyphenateStyleName(key)}:${value}${important ? ' !important' : ''};`
}

function createAtomicRules(
  identifier: string,
  property: string,
  value: any,
  condition = '',
  wrappers?: readonly string[],
  direct: boolean | 2 = false,
  classRepetitions = 1
): string[] {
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
    default:
      body = declaration(property, value)
      if (direct) body = body.slice(0, -1)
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

export function compositionRule(property: 'translate' | 'scale') {
  const isTranslate = property === 'translate'
  const identifier = isTranslate ? '_t-compose' : '_s-compose'
  const prefix = isTranslate ? '--t-' : '--t-scale-'
  const fallback = isTranslate ? '0px' : '1'
  const value = `var(${prefix}x, ${fallback}) var(${prefix}y, ${fallback})`
  const rules = [
    `:where(.${identifier}){${prefix}x:${fallback};${prefix}y:${fallback}}`,
    `.${identifier}{${property}:${value}}`,
  ]
  return { identifier, rules, value }
}

export function atomicRule(
  key: string,
  value: any,
  shortProp: string,
  hash: string,
  condition: string,
  wrappers: readonly string[] | undefined,
  direct: boolean | 2,
  classRepetitions: number,
  shorthand: boolean
): [string, any, string, undefined, string[]] {
  let identifier = `_${shortProp}-${hash}`
  if (key === 'pointerEvents' && !condition) {
    if (value === 'box-none') identifier = '_pe-boxnone'
    else if (value === 'box-only') identifier = '_pe-boxonly'
  }
  const rules = createAtomicRules(
    identifier,
    key,
    value,
    condition,
    wrappers,
    direct,
    direct && classRepetitions > 1 ? classRepetitions : !direct && shorthand ? 2 : 1
  )
  return [key, value, identifier, undefined, rules]
}
