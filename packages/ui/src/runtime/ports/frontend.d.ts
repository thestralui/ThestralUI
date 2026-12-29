import type { FunctionComponent, ReactNode } from 'react'

export function createFrontendViews(kind: 'select'): {
  option: FunctionComponent<{ value: string; children?: ReactNode }>
  optgroup: FunctionComponent<{ label: string; children?: ReactNode }>
}
