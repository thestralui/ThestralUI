'use client'

import { createContext, useContext, type ComponentProps, type ReactElement } from 'react'
import type { Input } from './input.parts'

export type FieldEditor = ReactElement<ComponentProps<typeof Input>>

// The decorated native editor reports focus transitions, but cannot supply
// arbitrary React Native focus events. Keep Field bookkeeping off those props.
export const FieldEditorFocus = /* @__PURE__ */ createContext<{
  onFocus(): void
  onBlur(): void
} | null>(null)

// Field supplies the wrapper so a standalone Input never imports the form
// binding, validation or editor focus machinery.
export const FieldEditorContext = createContext<
  ((editor: FieldEditor) => ReactElement) | null
>(null)

export function useFieldEditor(editor: FieldEditor) {
  const wrap = useContext(FieldEditorContext)
  return wrap ? wrap(editor) : editor
}
