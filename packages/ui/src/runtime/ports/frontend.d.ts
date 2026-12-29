import type { FunctionComponent, ReactNode } from 'react'
import type { ThestralUIProvider } from './component-host'

export function createFrontendViews(kind: 'host'): typeof ThestralUIProvider
export function createFrontendViews(kind: 'select'): {
  option: FunctionComponent<{ value: string; children?: ReactNode }>
  optgroup: FunctionComponent<{ label: string; children?: ReactNode }>
}
