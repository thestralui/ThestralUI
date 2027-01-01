'use client'

import { createContext, useContext, type ComponentProps, type ReactElement } from 'react'
import type { Input } from './input.parts'

export type FieldEditor = ReactElement<ComponentProps<typeof Input>>

// Field supplies the wrapper so a standalone Input never imports the form
// binding, validation or editor focus machinery.
export const FieldEditorContext = createContext<
  ((editor: FieldEditor) => ReactElement) | null
>(null)

export function useFieldEditor(editor: FieldEditor) {
  const wrap = useContext(FieldEditorContext)
  return wrap ? wrap(editor) : editor
}
