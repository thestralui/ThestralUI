import type { ReactNode } from 'react'
import { FieldEditorContext } from '../input/field-editor'
import { defaultFieldControl, FieldControlProvider } from './field-context'

/** Nested editors render the outer binding without registering additional values. */
export function FieldBoundary({ children }: { children: ReactNode }) {
  return (
    <FieldControlProvider value={defaultFieldControl}>
      <FieldEditorContext.Provider value={null}>{children}</FieldEditorContext.Provider>
    </FieldControlProvider>
  )
}
