import * as React from 'react'
import type { FieldControlContextValue } from './types'

// A provider can own more than one editor. Keep each editor's generated ID
// and edit history independent of the caption's current target.
export function useEditor(context: FieldControlContextValue): FieldControlContextValue {
  const generated = React.useId()
  const current = React.useRef<string | undefined>(undefined)
  const register = context.registerControl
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
