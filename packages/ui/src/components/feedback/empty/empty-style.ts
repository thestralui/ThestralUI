import type { ResolvedSizing } from '../../../../../core/src/style/expand/sizing'
import type { ReactNode } from 'react'

export function emptyTitle(size: ResolvedSizing, _theme: unknown) {
  return { fontSize: size.fontSize, lineHeight: size.lineHeight }
}

export const emptyDescription = emptyTitle
export const emptyGap = (size: ResolvedSizing) => size.gap
export const emptyIconChild = (children: ReactNode) => children
export const titleWeight = '600'
export const emptyIcon = {}
export const emptyActions = {}
