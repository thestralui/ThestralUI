'use client'

import { runtimeState } from '../runtime/runtime'
import { useContext, useSyncExternalStore } from 'react'
import type { TextStyle as NativeTextStyle } from './types/native'
import { MISSING_THEME_MESSAGE } from '../runtime/constants'
import { resolveStandaloneStylePiece } from './standaloneStylePiece'
import type { StylePiece, TextStyle } from './types/types'
import { getThemeStateContext, getThemeProviderScope } from './theme/useThemeState'
import { themeRegistry } from './theme/themeRegistry'

const skip = () => () => {}
const version = () => themeRegistry().revision
const inactive = () => 0

/** Resolves a style piece to a native/inline style object for compatibility props. */
export function useStyle(
  piece?: StylePiece | null
): (NativeTextStyle & TextStyle) | undefined {
  const scope = getThemeProviderScope(useContext(getThemeStateContext()))
  if (!scope) throw new Error(MISSING_THEME_MESSAGE)
  const snapshot = piece ? version : inactive
  useSyncExternalStore((piece && scope.subscribe) || skip, snapshot, snapshot)
  if (!piece) return
  const { theme, name } = scope.current
  const resolve = (
    runtimeState().styling as { resolve?: typeof resolveStandaloneStylePiece } | undefined
  )?.resolve
  return (resolve || resolveStandaloneStylePiece)(piece, theme, name) as NativeTextStyle &
    TextStyle
}
