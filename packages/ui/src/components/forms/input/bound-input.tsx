'use client'

import type { ComponentProps } from 'react'
import type { Value } from '../../control.types'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { Input } from './input.skin'

export type BoundInputProps = Omit<
  ComponentProps<typeof Input>,
  'value' | 'defaultValue' | 'onChange' | 'onInput' | 'onChangeText' | 'ref'
> &
  Value<string>

/** A single text value for Field and Form, with Input's skin and focus events. */
export function BoundInput({
  value,
  defaultValue,
  onValueChange,
  onFocus,
  onBlur,
  ...props
}: BoundInputProps) {
  const {
    editorProps,
    controlRef,
    value: text,
    setValue,
    onFocus: focus,
    onBlur: blur,
  } = useValueField<string>(
    {
      value,
      defaultValue,
      onValueChange,
      name: props.name,
      required: props.required,
      disabled: !!props.disabled,
      readOnly: props.readOnly,
      id: props.id,
      label: props['aria-label'] ?? props.accessibilityLabel,
      'aria-invalid': props['aria-invalid'],
      'aria-describedby': props['aria-describedby'],
      'aria-labelledby': props['aria-labelledby'],
    },
    '',
    { input: true }
  )
  return (
    <FieldBoundary>
      <Input
        {...props}
        {...editorProps}
        accessibilityHint={props.accessibilityHint ?? editorProps.accessibilityHint}
        ref={controlRef}
        value={text}
        onChange={(event) => setValue(event.target.value)}
        onFocus={(event) => {
          focus()
          onFocus?.(event)
        }}
        onBlur={(event) => {
          blur()
          onBlur?.(event)
        }}
      />
    </FieldBoundary>
  )
}
