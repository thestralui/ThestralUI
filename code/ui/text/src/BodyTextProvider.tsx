import type { ReactNode } from 'react'

export function BodyTextProvider({
  children,
}: {
  children?: ReactNode
  surface?: boolean
  passThrough?: boolean
}) {
  return children
}

export function plainSystemLabel(
  _props: Record<string, any>,
  _typography?: 'body' | 'bodyLarge' | 'link',
  _href?: string
): ReactNode {
  return null
}

export function useBodyTextStyle():
  | { inline?: boolean; render: typeof plainSystemLabel; style: {} }
  | undefined {
  return
}

export function useInlineText() {
  return false
}

export function withPlainLabel<P extends Record<string, any>, R>(
  fallback: (props: P, ref: R) => ReactNode
) {
  return fallback
}
