import {
  classifyBorderComponents,
  nativeBorderComponents,
  splitComponents,
} from './borderComponents'

export const borderTargets: Record<string, string[]> = {
  border: ['Top', 'Right', 'Bottom', 'Left'],
  borderTop: ['Top'],
  borderRight: ['Right'],
  borderBottom: ['Bottom'],
  borderLeft: ['Left'],
  outline: [''],
  borderBlock: ['BlockStart', 'BlockEnd'],
  borderInline: ['InlineStart', 'InlineEnd'],
}

type Emit<State, Cursor> = (
  state: State,
  key: string,
  value: string,
  cursor: Cursor,
  original: unknown,
  contextOnly: boolean
) => void

export function expandBorder<State, Cursor>(
  property: string,
  raw: string,
  native: boolean,
  state: State,
  cursor: Cursor,
  originalValue: unknown,
  contextOnly: boolean,
  emitProperty: Emit<State, Cursor>,
  emitResolved: Emit<State, Cursor>
) {
  const parts = classifyBorderComponents(raw, property === 'outline')
  if (native && property !== 'outline') {
    nativeBorderComponents(parts)
  }
  let { width, style, color } = parts
  if (style === 'none' && width === undefined) width = '0'
  if (native && width !== undefined) {
    // native width props want numbers; the CSS keywords map to their
    // user-agent px values (px so they convert instead of resolving as tokens)
    if (width === 'thin') width = '1px'
    else if (width === 'medium') width = '3px'
    else if (width === 'thick') width = '5px'
  }
  const targets = borderTargets[property]
  const prefix = property === 'outline' ? 'outline' : 'border'
  if (style !== undefined && native && property === 'border') {
    emitProperty(state, 'borderStyle', style, cursor, originalValue, contextOnly)
  }
  for (const target of targets) {
    const propBase = `${prefix}${target}`
    if (width !== undefined) {
      emitResolved(state, `${propBase}Width`, width, cursor, originalValue, contextOnly)
    }
    if (style !== undefined && !(native && property === 'border')) {
      emitProperty(state, `${propBase}Style`, style, cursor, originalValue, contextOnly)
    }
    if (color !== undefined) {
      emitResolved(state, `${propBase}Color`, color, cursor, originalValue, contextOnly)
    }
  }
}

export function expandTextDecoration<State, Cursor>(
  raw: string,
  native: boolean,
  state: State,
  cursor: Cursor,
  originalValue: unknown,
  contextOnly: boolean,
  emitResolved: Emit<State, Cursor>
) {
  const parts = splitComponents(raw)
  const combined = native && parts.includes('underline') && parts.includes('line-through')
  for (const part of parts) {
    if (combined && (part === 'line-through' || part === 'underline')) continue
    const property =
      part === 'solid' ||
      part === 'double' ||
      part === 'dotted' ||
      part === 'dashed' ||
      part === 'wavy'
        ? 'textDecorationStyle'
        : part === 'underline' ||
            part === 'overline' ||
            part === 'line-through' ||
            part === 'none'
          ? 'textDecorationLine'
          : 'textDecorationColor'
    emitResolved(state, property, part, cursor, originalValue, contextOnly)
  }
  if (combined)
    emitResolved(
      state,
      'textDecorationLine',
      'underline line-through',
      cursor,
      originalValue,
      contextOnly
    )
}
