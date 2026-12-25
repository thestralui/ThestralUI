'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { useId, type ComponentProps } from 'react'
import { highContrastName } from '../helpers/themes'
import { useHighContrast } from '../hooks/useHighContrast'
import { getSetting } from '../config'
import { useThemeConfig } from '../contexts/ThemeConfigContext'
import { THEME_CLASSNAME_PREFIX } from '../constants/constants'
import type { ThemeProviderProps } from '../types'
import { Theme } from './Theme'

// The provider alone supplies the root marker consumed by ActiveTheme.
const RootTheme: (
  props: ComponentProps<typeof Theme> & { _isRoot: typeof useId }
) => React.ReactNode = Theme

function useNativeTheme(name: ThemeProviderProps['defaultTheme']) {
  const config = useThemeConfig()
  const high = useHighContrast()
  const variant = high && name && highContrastName(name)
  return variant && variant in config.themes ? variant : name
}

const usePlatformTheme: typeof useNativeTheme =
  process.env.THESTRALUI_TARGET === 'native' ? useNativeTheme : (name) => name

export const ThemeProvider = (props: ThemeProviderProps) => {
  'use no memo'

  const name = usePlatformTheme(props.defaultTheme)

  // a subtree root shares its document with a page that has its own theme, so
  // the document-level class is not its to write
  const addThemeClassName = props.isSubtreeRoot ? false : getSetting('addThemeClassName')

  // ensure theme is attached to root body node as well to work with modals by default
  useIsomorphicLayoutEffect(() => {
    if (process.env.THESTRALUI_TARGET !== 'web' || addThemeClassName === false) return
    const cn = `${THEME_CLASSNAME_PREFIX}${props.defaultTheme}`
    const target = addThemeClassName === 'html' ? document.documentElement : document.body
    target.classList.add(cn)
    return () => {
      target.classList.remove(cn)
    }
  }, [props.defaultTheme, addThemeClassName])

  // we completely disable the className here if its set to any value, 'root', 'body', or false
  // because in all cases we are putting the classname elsewhere
  // if its undefined, then the default behavior applies and we use the className here
  // a subtree root always carries it, because nothing above it will
  const forceClassName = props.isSubtreeRoot || addThemeClassName === undefined

  return (
    <RootTheme
      className={props.className}
      name={name}
      forceClassName={forceClassName}
      _isRoot={useId}
    >
      {props.children}
    </RootTheme>
  )
}
