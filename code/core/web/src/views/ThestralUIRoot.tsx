import React from 'react'
import { useDidFinishSSR } from '@thestralui/use-did-finish-ssr'
import { getConfig, getSetting } from '../config'
import { ThemeName } from '../types'
import { LanguageClasses } from './FontLanguage'
import { Theme } from './Theme'

let defaultFontClass = ''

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
  ref?: React.Ref<HTMLSpanElement>
  style?: React.CSSProperties
}) {
  // cache the font class name
  if (!defaultFontClass) {
    const config = getConfig()
    const defaultFont = config.defaultFont
    if (defaultFont) {
      defaultFontClass = `font_${defaultFont}`
    }
  }

  const hydrated = useDidFinishSSR()
  const documentTheme = getSetting('addThemeClassName')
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
    <Theme passThrough={passThrough} contain forceClassName name={theme}>
      {Object.keys(languages).length ? (
        <span
          className={Object.values(languages).join(' ')}
          style={{ display: 'contents' }}
        >
          {contents}
        </span>
      ) : (
        contents
      )}
    </Theme>
  )
}
