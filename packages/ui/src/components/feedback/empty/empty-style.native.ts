import { PlatformColor } from '../../../styling/ports/native-host'
import { isAndroid } from '../../../runtime/environment'
import { type ResolvedSizing } from '@thestralui/core/style/expand/sizing'
import { SystemSymbol, type SystemSymbolProps } from '../../media/icon/control-symbol'
import { cloneElement, isValidElement, type ReactNode } from 'react'

const titleStyle = { family: 'System', leading: 6 } as const
const detailStyle = { family: 'System', leading: 5 } as const
const headings: Record<string, number> = { xs: 17, sm: 18, md: 20, lg: 22, xl: 24 }
const descriptions: Record<string, number> = { xs: 12, sm: 13, md: 14, lg: 15, xl: 17 }
function labelColor(name: string) {
  const color = !isAndroid && PlatformColor?.(name)
  return color && typeof color === 'object' ? color : undefined
}

// A palette with just one foreground explicitly uses that ink for all text.
// With distinct text roles, use the system label hierarchy on iOS.
function labelStyle(theme: unknown, color: object | undefined) {
  if (!color || !theme || typeof theme !== 'object' || !('placeholder-color' in theme))
    return
  return { color }
}

export function emptyTitle(size: ResolvedSizing, theme: unknown) {
  const fontSize = headings[size.name]
  return fontSize
    ? {
        fontSize,
        lineHeight: `${fontSize + titleStyle.leading}px`,
        ...(!isAndroid && {
          fontFamily: titleStyle.family,
          ...labelStyle(theme, labelColor('labelColor')),
        }),
      }
    : { fontSize: size.fontSize, lineHeight: size.lineHeight }
}

export function emptyDescription(size: ResolvedSizing, theme: unknown) {
  const fontSize = descriptions[size.name]
  if (isAndroid || !fontSize)
    return { fontSize: size.fontSize, lineHeight: size.lineHeight }
  return {
    ...labelStyle(theme, labelColor('secondaryLabelColor')),
    fontFamily: detailStyle.family,
    fontSize,
    lineHeight: `${fontSize + detailStyle.leading}px`,
  }
}

export function emptyIconChild(children: ReactNode) {
  const secondary = labelColor('secondaryLabelColor')
  if (
    secondary &&
    isValidElement<SystemSymbolProps>(children) &&
    children.type === SystemSymbol &&
    children.props.color == null
  ) {
    return cloneElement(children, { color: secondary })
  }
  return children
}

export const titleWeight = isAndroid ? '500' : '700'
// Keep the heading and detail close together. The illustration and the
// action row have their own separation outside that text group.
export const emptyGap = (size: ResolvedSizing) => (isAndroid ? size.gap : 4)
export const emptyIcon = { marginBottom: isAndroid ? 6 : 14 }
export const emptyActions = { marginTop: isAndroid ? 12 : 4 }
