import type { ResolvedSizing } from '@thestralui/core'

export function emptyTitle(size: ResolvedSizing) {
  return { fontSize: size.fontSize, lineHeight: size.lineHeight }
}

export const titleWeight = '600'
export const emptyIcon = {}
export const emptyActions = {}
