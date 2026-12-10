import type { TextStyle as NativeTextStyle } from '@thestralui/react-native-types'
import type { StylePiece, TextStyle } from '../types'
import { resolveStylePieceForTheme } from '../helpers/getSplitStyles'
import { useRawThemeState } from './useTheme'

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
