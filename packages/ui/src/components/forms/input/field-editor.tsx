'use client'

import {
  createContext,
  useContext,
  type ComponentProps,
  type ComponentType,
  type ReactElement,
} from 'react'
import type { Input } from './input.parts'

export type FieldEditorProps = { editor: ReactElement<ComponentProps<typeof Input>> }

// Field supplies the registration component so a standalone Input never
// imports the form binding, validation or editor focus machinery.
export const FieldEditorContext = createContext<ComponentType<FieldEditorProps> | null>(
  null
)

export function useFieldEditor(editor: FieldEditorProps['editor']) {
  const Register = useContext(FieldEditorContext)
  return Register ? <Register editor={editor} /> : editor
}
