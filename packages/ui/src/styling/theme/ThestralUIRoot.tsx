'use client'

import React from 'react'
import { useDidFinishSSR } from '../../runtime/hydration'
import { useThemeConfig } from '../ThemeConfigContext'
import { ThemeName } from '../types/types'
import { LanguageClasses, languageScopeProps } from '../typography/FontLanguage'
import { Theme } from './Theme'

function fontClass(token?: string) {
  return `_dsp_contents ${token ? `font_${token}` : ''}`
}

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
  const hydrated = useDidFinishSSR()
  if (!isRootRoot) {
    return (
      <PortalThemeRoot theme={theme} passThrough={passThrough} ref={ref} style={style}>
        {children}
      </PortalThemeRoot>
    )
  }
  const documentTheme = config.settings.addThemeClassName
  // A local class wins over the document's media rules, even when the
  // server guessed the wrong scheme. Keep it only for palettes without a pair.
  const followsPreference =
    config.settings.shouldAddPrefersColorThemes &&
    (theme === 'light' || theme === 'dark') &&
    config.themes.light &&
    config.themes.dark
  const paintTheme =
    !hydrated &&
    !followsPreference &&
    (documentTheme === 'body' || documentTheme === 'html')
      ? ` t_${theme}`
      : ''
  return (
    <span
      ref={ref}
      style={style}
      className={fontClass(config.defaultFontToken) + paintTheme}
    >
      {children}
    </span>
  )
}

// Portals restore the surrounding theme and language. They never choose the
// document's initial scheme, so keep that code out of standalone overlays.
export function PortalThemeRoot({
  children,
  theme,
  passThrough,
  ref,
  style,
}: Omit<React.ComponentProps<typeof ThestralUIRoot>, 'isRootRoot'>) {
  const { defaultFontToken } = useThemeConfig()
  const languages = React.useContext(LanguageClasses)
  const contents = (
    <span ref={ref} style={style} className={fontClass(defaultFontToken)}>
      {children}
    </span>
  )

  return (
    <Theme passThrough={passThrough} forceClassName name={theme}>
      {Object.keys(languages).length ? (
        <span {...languageScopeProps(languages)}>{contents}</span>
      ) : (
        contents
      )}
    </Theme>
  )
}
