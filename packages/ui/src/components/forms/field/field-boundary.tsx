import type { ReactNode } from 'react'
import { defaultFieldControl, FieldControlProvider } from './field-context'

/** Nested editors render the outer binding without registering additional values. */
export function FieldBoundary({ children }: { children: ReactNode }) {
  return (
    <FieldControlProvider value={defaultFieldControl}>{children}</FieldControlProvider>
  )
}
