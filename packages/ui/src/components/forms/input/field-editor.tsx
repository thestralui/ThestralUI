'use client'

import { cloneElement, useContext, type ComponentProps, type ReactElement } from 'react'
import { useComposedRefs } from '../../../runtime/refs'
import { FieldBoundary } from '../field/field-boundary'
import { defaultFieldControl, FieldControlContext } from '../field/field-context'
import { useValueField } from '../field/use-value-field'
import type { Input } from './input.parts'

type Editor = ReactElement<ComponentProps<typeof Input>>

// Both skins reach this point with an element for the actual editor. Standalone
// editors and the editors of typed controls keep their usual host behaviour.
export function useFieldEditor(editor: Editor) {
  const field = useContext(FieldControlContext)
  return field === defaultFieldControl ? editor : <RegisteredEditor editor={editor} />
}

function RegisteredEditor({ editor }: { editor: Editor }) {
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
