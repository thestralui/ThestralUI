'use client'

import { cloneElement } from 'react'
import { isWeb } from '../../../runtime/environment'
import { useComposedRefs } from '../../../runtime/refs'
import { FieldEditorFocus, type FieldEditor } from '../input/field-editor'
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
      label:
        props['aria-label'] ??
        props.accessibilityLabel ??
        (isWeb ? undefined : props.label),
      'aria-invalid': props['aria-invalid'],
      'aria-describedby': props['aria-describedby'],
      'aria-labelledby': props['aria-labelledby'],
    },
    '',
    { input: 'value' }
  )
  const ref = useComposedRefs(field.controlRef, props.ref)
  const binding = cloneElement(editor, {
    ...field.editorProps,
    accessibilityHint: props.accessibilityHint ?? field.editorProps.accessibilityHint,
    ref,
    onChangeText: field.setValue,
    // The system editor already exposes its disabled state. Only caller
    // options that need a full React Native event should select that host.
    ...(!isWeb && { accessibilityState: props.accessibilityState }),
    onFocus: isWeb
      ? (event) => {
          field.onFocus()
          props.onFocus?.(event)
        }
      : props.onFocus,
    onBlur: isWeb
      ? (event) => {
          field.onBlur()
          props.onBlur?.(event)
        }
      : props.onBlur,
  })
  return (
    <FieldBoundary>
      {isWeb ? (
        binding
      ) : (
        <FieldEditorFocus.Provider value={field}>{binding}</FieldEditorFocus.Provider>
      )}
    </FieldBoundary>
  )
}
