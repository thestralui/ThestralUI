'use client'

import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { useId, useRef, type ComponentProps } from 'react'
import { DocumentMarker } from '../../runtime/ports/DocumentMarker'
import { getSetting } from '../config'
import { highContrastName } from './themes'
import { useHighContrast } from './useHighContrast'
import { useThemeConfig } from '../ThemeConfigContext'
import type { ThemeProviderProps } from '../types/types'
import { claimThemeClass } from '../../runtime/ports/browserStyles'
import { Theme } from './Theme'

// The provider alone supplies the root marker consumed by ActiveTheme.
const RootTheme: (
  props: ComponentProps<typeof Theme> & { _isRoot: typeof useId }
) => React.ReactNode = Theme

function usePlatformTheme(name: ThemeProviderProps['defaultTheme']) {
  const config = useThemeConfig()
  const high = useHighContrast()
  const variant = high && name && highContrastName(name)
  return variant && variant in config.themes ? variant : name
}

function DocumentTheme({
  name,
  subtree,
}: {
  name: ThemeProviderProps['defaultTheme']
  subtree?: boolean
}) {
  const marker = useRef<React.ComponentRef<'template'>>(null)
  const placement = useThemeConfig().settings.addThemeClassName
  useIsomorphicLayoutEffect(() => {
    if (!marker.current || !name || subtree || placement === false) return
    return claimThemeClass(name, marker.current, placement)
  }, [name, placement, subtree])
  return <DocumentMarker ref={marker} />
}

export const ThemeProvider = (props: ThemeProviderProps) => {
  'use no memo'
  const name = usePlatformTheme(props.defaultTheme)
  const settings = useThemeConfig().settings
  const placement =
    process.env.THESTRALUI_TARGET === 'native'
      ? getSetting('addThemeClassName')
      : settings.addThemeClassName
  // Only local roots pin their scheme. A document root can be rendered on
  // the server before the user's scheme is known.
  const ownsScheme =
    props.isSubtreeRoot ||
    placement === undefined ||
    (process.env.THESTRALUI_TARGET === 'web' && placement === false)
  const contents = (
    <RootTheme
      className={props.className}
      name={name}
      forceClassName={ownsScheme}
      _isRoot={useId}
    >
      {props.children}
    </RootTheme>
  )
  if (process.env.THESTRALUI_TARGET !== 'web') return contents
  return (
    <>
      <DocumentTheme name={props.defaultTheme} subtree={props.isSubtreeRoot} />
      {contents}
    </>
  )
}
