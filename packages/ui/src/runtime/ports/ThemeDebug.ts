import type { CSSProperties, ReactElement, ReactNode } from 'react'

export let ThemeDebug: (props: {
  id: string
  disabled?: boolean
  snapshot: object
  templates: Record<'code' | 'div', ReactElement<{ style?: CSSProperties }>>
  children: ReactNode
}) => ReactNode

export function bindThemeDebug(host: { ThemeDebug: typeof ThemeDebug }) {
  ;({ ThemeDebug } = host)
}
