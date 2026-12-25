import { isAndroid, type ResolvedSizing } from '@thestralui/core'

const headings: Record<string, number> = { xs: 17, sm: 18, md: 20, lg: 22, xl: 24 }

export function emptyTitle(size: ResolvedSizing) {
  const fontSize = headings[size.name]
  return fontSize
    ? { fontSize, lineHeight: `${fontSize + 6}px` }
    : { fontSize: size.fontSize, lineHeight: size.lineHeight }
}

export const titleWeight = isAndroid ? '500' : '600'
export const emptyIcon = { marginBottom: 6 }
export const emptyActions = { marginTop: 12 }
