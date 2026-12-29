import * as React from 'react'
import type { FieldControlContextValue } from './field.types'

// Before effects run the caption already points at the provider's default ID.
// Reserve that ID for the first editor only. The registration callback is
// stable for each Field or Item, even as its active caption target changes.
const primaryEditors = new WeakMap<
  FieldControlContextValue['registerControl'],
  { owner: string; id: string }
>()
export function useEditor(context: FieldControlContextValue): FieldControlContextValue {
  const owner = React.useId()
  const current = React.useRef<string | undefined>(undefined)
  const register = context.registerControl
  let primary = primaryEditors.get(register)
  if (!primary && context.ariaProps.id) {
    primary = { owner, id: context.ariaProps.id }
    primaryEditors.set(register, primary)
  }
  const generated = primary?.owner === owner ? primary.id : owner
  const registerControl = React.useCallback<FieldControlContextValue['registerControl']>(
    (control) => {
      const id = control.id ?? generated
      current.current = id
      return register({
        ...control,
        id,
        get required() {
          return control.required
        },
        get disabled() {
          return control.disabled
        },
      })
    },
    [generated, register]
  )
  return React.useMemo(() => {
    if (!context.ariaProps.id) return context
    // Only the internal web adapter accepts an explicit source ID. Public
    // bindings retain their platform-independent call signatures.
    const editor: {
      onFocus(id?: string): void
      onBlur(value?: unknown, id?: string): void
      onChange(value: unknown, id?: string): void
    } = context
    return {
      ...context,
      ariaProps: { ...context.ariaProps, id: generated },
      registerControl,
      onFocus: () => editor.onFocus(current.current),
      onBlur: (value?: unknown) => editor.onBlur(value, current.current),
      onChange: (value: unknown) => editor.onChange(value, current.current),
    }
  }, [context, generated, registerControl])
}
