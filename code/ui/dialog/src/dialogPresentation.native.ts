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

export const dialogTitleStyle = {
  fontFamily: 'body',
  fontSize: isAndroid ? 24 : 17,
  lineHeight: isAndroid ? 32 : 22,
  fontWeight: '400',
  letterSpacing: 0,
  ...(!isAndroid && { textAlign: 'center' as const }),
} as const
