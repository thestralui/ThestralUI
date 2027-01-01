'use client'

import { cloneElement } from 'react'
import { useComposedRefs } from '../../../runtime/refs'
import type { FieldEditor } from '../input/field-editor'
import { FieldBoundary } from './field-boundary'
import { useValueField } from './use-value-field'

export function registerEditor(editor: FieldEditor) {
  return <RegisteredEditor editor={editor} />
}

function RegisteredEditor({ editor }: { editor: FieldEditor }) {
  const props = editor.props
  const field = useValueField<string>(
    {
      value: props.value == null ? undefined : String(props.value),
      defaultValue: String(props.defaultValue ?? ''),
      onValueChange: props.onChangeText,
      name: props.name,
      required: props.required,
      disabled: !!props.disabled || !!props.inert,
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
  const ref = useComposedRefs(field.controlRef, props.ref)
  return (
    <FieldBoundary>
      {cloneElement(editor, {
        ...field.editorProps,
        accessibilityHint: props.accessibilityHint ?? field.editorProps.accessibilityHint,
        ref,
        onChangeText: field.setValue,
        onFocus(event) {
          field.onFocus()
          props.onFocus?.(event)
        },
        onBlur(event) {
          field.onBlur()
          props.onBlur?.(event)
        },
      })}
    </FieldBoundary>
  )
}
