import type { CSSProperties, ReactElement, ReactNode } from 'react'

export function ThemeDebug(props: {
  id: string
  disabled?: boolean
  snapshot: object
  templates: Record<'code' | 'div', ReactElement<{ style?: CSSProperties }>>
  children: ReactNode
}): ReactNode
