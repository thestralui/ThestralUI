import type { TextStyle as NativeTextStyle } from './types/native'
import type { StylePiece, TextStyle } from './types/types'
import { resolveStylePieceForTheme } from './getSplitStyles'
import { useRawThemeState } from './theme/useTheme'

const resolveTheme = { needsUpdate: () => true }
const skipTheme = { disable: true, passThrough: true }

/** Resolves a style piece to a native/inline style object for compatibility props. */
export function useStyle(
  piece?: StylePiece | null
): (NativeTextStyle & TextStyle) | undefined {
  const themeState = useRawThemeState(piece ? resolveTheme : skipTheme)
  if (!piece) return
  return resolveStylePieceForTheme(piece, themeState.theme, themeState.name)
}
