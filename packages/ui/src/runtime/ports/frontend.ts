import type { FunctionComponent, ReactNode } from 'react'
import type { ComponentHost } from './component-host'

export let createFrontendViews: ((kind: 'host') => ComponentHost) &
  ((kind: 'select') => {
    option: FunctionComponent<{ value: string; children?: ReactNode }>
    optgroup: FunctionComponent<{ label: string; children?: ReactNode }>
  })

export function bindFrontend(host: { createFrontendViews: typeof createFrontendViews }) {
  ;({ createFrontendViews } = host)
}
