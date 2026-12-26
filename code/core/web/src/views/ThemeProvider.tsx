'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { useId, useRef, type ComponentProps } from 'react'
import { DocumentMarker } from '../dom/DocumentMarker'
import { getSetting } from '../config'
import { highContrastName } from '../helpers/themes'
import { useHighContrast } from '../hooks/useHighContrast'
import { useThemeConfig } from '../contexts/ThemeConfigContext'
import { THEME_CLASSNAME_PREFIX } from '../constants/constants'
import type { ThemeProviderProps } from '../types'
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

// A provider only releases classes it installed. A host page can also own
// a pre-existing class and several React roots can share the same document.
const claims = new WeakMap<Element, Map<string, { count: number; installed: boolean }>>()
function claim(target: Element, name: string) {
  let classes = claims.get(target)
  if (!classes) claims.set(target, (classes = new Map()))
  const entry = classes.get(name) ?? {
    count: 0,
    installed: !target.classList.contains(name),
  }
  classes.set(name, entry)
  entry.count++
  target.classList.add(name)
  return () => {
    if (--entry.count) return
    classes.delete(name)
    if (entry.installed) target.classList.remove(name)
  }
}

function DocumentTheme({
  name,
  subtree,
}: {
  name: ThemeProviderProps['defaultTheme']
  subtree?: boolean
}) {
  const marker = useRef<HTMLTemplateElement>(null)
  const placement = useThemeConfig().settings.addThemeClassName
  useIsomorphicLayoutEffect(() => {
    const doc = marker.current?.ownerDocument
    if (!doc || !name || subtree || placement === false) return
    return claim(
      placement === 'html' ? doc.documentElement : doc.body,
      THEME_CLASSNAME_PREFIX + name
    )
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
