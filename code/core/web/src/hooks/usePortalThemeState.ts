'use client'

import { useContext } from 'react'

import { getThemeProviderScope, ThemeStateContext } from './useThemeState'
import { useThemeName } from './useThemeName'
import { themeUpdateStateKey, type ThemeUpdateState } from '../helpers/themeUpdateState'

export type PortalThemeState = {
  name: string
  /** Root-most first, so a consumer can replay them in authored order. */
  layers: ThemeUpdateState[]
}

/**
 * The theme state a portal must carry across the mount boundary.
 *
 * A name alone is not enough: `<ThemeUpdate background="#0b2545">` puts its
 * values on a CSS custom-property node in the mount ancestry, and portaled
 * content is not a descendant of that node.
 */
export function usePortalThemeState(): PortalThemeState {
  const name = useThemeName()
  const layers: ThemeUpdateState[] = []
  const scope = useContext(ThemeStateContext)
  let cursor = getThemeProviderScope(scope)
  while (cursor) {
    if (cursor.layer) layers.unshift(cursor.layer)
    const parent = getThemeProviderScope(cursor.current.parentScope ?? '')
    // A named palette can reset inline values inherited from its parent.
    // Only cross that boundary when the resolved subtheme retained overrides.
    if (
      process.env.THESTRALUI_TARGET === 'web' &&
      parent &&
      cursor.current.name !== parent.current.name &&
      !cursor.current.theme?.[themeUpdateStateKey]
    ) {
      break
    }
    cursor = parent
  }
  return { name, layers }
}
