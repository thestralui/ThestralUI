'use client'

import React from 'react'
import { useDidFinishSSR } from '../../runtime/hydration'
import { useThemeConfig } from '../ThemeConfigContext'
import { ThemeName } from '../types/types'
import { LanguageClasses } from '../typography/FontLanguage'
import { getThemedChildren, Theme } from './Theme'

/**
 * Applies default font class and CSS variable inheritance via display:contents.
 * Used by ThestralUIProvider at the root and by portals to re-establish font scope.
 */
export function ThestralUIRoot({
  children,
  theme,
  isRootRoot,
  passThrough,
  ref,
  style,
}: {
  children: React.ReactNode
  theme: ThemeName
  isRootRoot?: boolean
  passThrough?: boolean
  ref?: React.Ref<React.ComponentRef<'span'>>
  style?: React.CSSProperties
}) {
  const config = useThemeConfig()
  const defaultFontClass = config.defaultFontToken
    ? `font_${config.defaultFontToken}`
    : ''
  const hydrated = useDidFinishSSR()
  const documentTheme = config.settings.addThemeClassName
  const paintTheme =
    isRootRoot && !hydrated && (documentTheme === 'body' || documentTheme === 'html')
      ? ` t_${theme}`
      : ''
  const languages = React.useContext(LanguageClasses)
  const contents = (
    <span
      ref={ref}
      style={style}
      // font_body (or default font) sets all font properties via shared CSS rule
      className={`_dsp_contents ${defaultFontClass}${paintTheme}`}
    >
      {children}
    </span>
  )

  // at root, ThemeProvider already applied theme - skip re-wrapping
  // for portals/modals, we re-thread the theme so each root gets the right className setup
  if (isRootRoot) {
    return contents
  }

  return (
    <Theme passThrough={passThrough} forceClassName name={theme}>
      {Object.keys(languages).length
        ? getThemedChildren(contents, {
            languageClassName: Object.values(languages).join(' '),
          })
        : contents}
    </Theme>
  )
}
