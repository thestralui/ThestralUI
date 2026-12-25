'use client'

import { useContext, useSyncExternalStore } from 'react'
import type { TextStyle as NativeTextStyle } from '@thestralui/react-native-types'
import { MISSING_THEME_MESSAGE } from '../constants/constants'
import { resolveStandaloneStylePiece } from '../helpers/standaloneStylePiece'
import { resolveRenderedStylePiece } from '../style'
import type { StylePiece, TextStyle } from '../types'
import { ThemeStateContext, getThemeProviderScope } from './useThemeState'
import { themeRevision } from './themeRegistry'

const skip = () => () => {}
const version = () => themeRevision
const inactive = () => 0

/** Resolves a style piece to a native/inline style object for compatibility props. */
export function useStyle(
  piece?: StylePiece | null
): (NativeTextStyle & TextStyle) | undefined {
  const scope = getThemeProviderScope(useContext(ThemeStateContext))
  if (!scope) throw new Error(MISSING_THEME_MESSAGE)
  const snapshot = piece ? version : inactive
  useSyncExternalStore((piece && scope.subscribe) || skip, snapshot, snapshot)
  if (!piece) return
  const { theme, name } = scope.current
  return (resolveRenderedStylePiece || resolveStandaloneStylePiece)(
    piece,
    theme,
    name
  ) as NativeTextStyle & TextStyle
}
