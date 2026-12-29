import type { FunctionComponent, ReactNode } from 'react'
import type { ComponentHost } from './component-host'

export function createFrontendViews(kind: 'host'): ComponentHost
export function createFrontendViews(kind: 'select'): {
  option: FunctionComponent<{ value: string; children?: ReactNode }>
  optgroup: FunctionComponent<{ label: string; children?: ReactNode }>
}
