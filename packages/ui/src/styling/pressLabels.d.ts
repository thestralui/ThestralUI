import type { ReactNode } from 'react'

// Component assembly supplies the label readers for the active host.
export function containsAction(node: ReactNode): boolean
export function getPressLabel(
  node: ReactNode,
  hosts: { Text: unknown; View: unknown } | undefined,
  inline?: boolean
): string | undefined
