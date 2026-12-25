import { isAndroid, isIos } from '@thestralui/constants'

// UIKit already insets its scrolling body. Material owns the window, but
// leaves all spacing inside a custom dialog view to the application.
export const dialogContentInset = isAndroid ? { padding: 24 } : {}

// A percentage belongs to the sheet, not to its unbounded scrolling body.
// UIKit recognizes 50% and 100% as its own medium and large detents.
export function dialogDetent(height: unknown) {
  if (!isIos || typeof height !== 'string' || !height.endsWith('%')) return
  const value = Number(height.slice(0, -1))
  if (value > 0 && value <= 100) return [{ type: 'percent' as const, value }]
}

// Material headlineSmall and UIKit body. Styled text accepts unitless
// leading, so retain the ratio when a caller overrides just the font size.
const headlineSmall = { family: 'sans-serif', size: 24, line: 32 } as const
const body = { family: 'System', size: 17, line: 22 } as const
const title = isAndroid ? headlineSmall : body

function iosTitle() {
  // The static evaluation host has no UIKit colour resolver.
  const { PlatformColor } = require('react-native') as typeof import('react-native')
  return { textAlign: 'center' as const, color: PlatformColor?.('labelColor') ?? 'color' }
}

export const dialogTitleStyle = {
  fontFamily: title.family,
  fontSize: title.size,
  lineHeight: title.line / title.size,
  fontWeight: '400',
  letterSpacing: 0,
  ...(isIos && iosTitle()),
} as const
