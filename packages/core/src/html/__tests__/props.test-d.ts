/**
 * tsc checks the accepted literals and rejected keys or values together.
 * Use key checks for excess properties, since all the element props are optional.
 */

import type { ReactElement } from 'react'
import { expectTypeOf } from 'vitest'

import type {
  AriaRole,
  AutoComplete,
  InputType,
  StrictDOMAnchorProps,
  StrictDOMButtonProps,
  StrictDOMImageProps,
  StrictDOMInputProps,
  StrictDOMLabelProps,
  StrictDOMListItemProps,
  StrictDOMOptionProps,
  StrictDOMProps,
  StrictDOMPropsByTag,
  StrictDOMSelectProps,
  StrictDOMTextAreaProps,
  StrictDOMVoidProps,
} from '@thestralui/ui/styling/html/props'

declare const accept: <T>(props: T) => void

// element-specific props reach the element that owns them
accept<StrictDOMAnchorProps>({
  href: 'https://github.com/roopism/thestralUI',
  target: '_blank',
  rel: 'noreferrer',
})
accept<StrictDOMButtonProps>({ type: 'submit', disabled: true })
accept<StrictDOMImageProps>({
  src: 'a.png',
  alt: 'a',
  width: 10,
  height: 10,
  loading: 'lazy',
})
accept<StrictDOMInputProps>({
  type: 'password',
  value: 'x',
  placeholder: 'p',
  maxLength: 3,
})
accept<StrictDOMLabelProps>({ for: 'field' })
accept<StrictDOMListItemProps>({ value: 3 })
accept<StrictDOMOptionProps>({ value: 'a', label: 'A' })
accept<StrictDOMSelectProps>({ value: ['a', 'b'], multiple: true })
accept<StrictDOMTextAreaProps>({ rows: 4, defaultValue: 'x' })

// Element-only keys must stay off unrelated tags.
expectTypeOf<StrictDOMProps>().not.toHaveProperty('href')
expectTypeOf<StrictDOMProps>().not.toHaveProperty('src')
expectTypeOf<StrictDOMProps>().not.toHaveProperty('for')
expectTypeOf<StrictDOMInputProps>().not.toHaveProperty('rows')
expectTypeOf<StrictDOMButtonProps>().not.toHaveProperty('href')

// Keep the per-element value unions narrow.
expectTypeOf<'3'>().not.toExtend<StrictDOMListItemProps['value']>()
expectTypeOf<['a', 'b']>().not.toExtend<StrictDOMInputProps['value']>()
expectTypeOf<'password'>().not.toExtend<StrictDOMButtonProps['type']>()
expectTypeOf<'reset'>().not.toExtend<StrictDOMButtonProps['type']>()

// aria props and their value sets
accept<StrictDOMProps>({ 'aria-label': 'x', 'aria-hidden': true, 'aria-level': 2 })
accept<StrictDOMProps>({ 'aria-checked': 'mixed', role: 'button' })
expectTypeOf<'two'>().not.toExtend<StrictDOMProps['aria-level']>()
expectTypeOf<'widget'>().not.toExtend<StrictDOMProps['role']>()
expectTypeOf<StrictDOMProps>().not.toHaveProperty('aria-labeled-by')

// data-* passes through, and data-testid keeps its narrower type
accept<StrictDOMProps>({ 'data-testid': 'x', 'data-anything': 1, 'data-flag': true })
expectTypeOf<1>().not.toExtend<StrictDOMProps['data-testid']>()

// Capture-phase listeners are absent even on interactive elements.
expectTypeOf<StrictDOMProps>().not.toHaveProperty('onKeyDownCapture')
expectTypeOf<StrictDOMProps>().not.toHaveProperty('onWheelCapture')
expectTypeOf<StrictDOMButtonProps>().not.toHaveProperty('onClickCapture')

// event payloads are the cross-platform subset
accept<StrictDOMProps>({ onClick: (event) => event.pageX })
accept<StrictDOMProps>({ onKeyDown: (event) => event.key })
accept<StrictDOMInputProps>({ onChange: (event) => event.target.value })
accept<StrictDOMImageProps>({ onLoad: (event) => event.target.naturalWidth })
type Click = Parameters<NonNullable<StrictDOMProps['onClick']>>[0]
type Focus = Parameters<NonNullable<StrictDOMProps['onFocus']>>[0]
expectTypeOf<Click>().not.toHaveProperty('key')
expectTypeOf<Focus>().toBeUnknown()

// the content model decides what children a tag takes
accept<StrictDOMProps>({ children: 'text' })
accept<StrictDOMVoidProps>({})
expectTypeOf<'text'>().not.toExtend<StrictDOMVoidProps['children']>()
expectTypeOf<'text'>().not.toExtend<StrictDOMImageProps['children']>()
expectTypeOf<'text'>().not.toExtend<StrictDOMTextAreaProps['children']>()
accept<StrictDOMOptionProps>({ children: 'text' })
expectTypeOf<ReactElement>().not.toExtend<StrictDOMOptionProps['children']>()

// Exercise the tag map independently of the named interfaces.
declare const forTag: <K extends keyof StrictDOMPropsByTag>(
  tag: K,
  props: StrictDOMPropsByTag[K]
) => void

forTag('a', { href: 'https://github.com/roopism/thestralUI' })
expectTypeOf<StrictDOMPropsByTag['div']>().not.toHaveProperty('href')
forTag('br', {})
expectTypeOf<'text'>().not.toExtend<StrictDOMPropsByTag['br']['children']>()
forTag('li', { value: 3 })
expectTypeOf<'3'>().not.toExtend<StrictDOMPropsByTag['li']['value']>()
forTag('input', { type: 'email' })
expectTypeOf<'email'>().not.toExtend<StrictDOMPropsByTag['button']['type']>()

// the value unions are exported for authors to reference
accept<AriaRole>('listitem')
accept<AutoComplete>('one-time-code')
accept<InputType>('datetime-local')
expectTypeOf<'richtext'>().not.toExtend<InputType>()
