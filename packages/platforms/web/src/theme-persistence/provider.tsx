'use client'

import * as React from 'react'
import { createElementWithChildren } from '../rendering/createElement/index'
import { memo, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { themeScript, type ThemeScriptOptions } from './pre-paint'
import { MEDIA, colorSchemes } from './constants'
import { getSystemTheme, getTheme } from './helpers'
import { ThemeSettingContext } from './ThemeSettingContext'
import type { ThemeProviderProps, UseThemeProps } from './UseThemeProps'

type RenderScript = (source: string) => React.ReactNode

function useCallbackRef<Args extends unknown[]>(callback: (...args: Args) => void) {
  const ref = React.useRef(callback)
  React.useInsertionEffect(() => {
    ref.current = callback
  }, [callback])
  return React.useCallback((...args: Args) => ref.current(...args), [])
}

export const ThemeProvider: React.FunctionComponent<
  ThemeProviderProps & { renderScript?: RenderScript }
> = memo(
  ({
    forcedTheme,
    disableTransitionOnChange = false,
    enableSystem = true,
    enableColorScheme = true,
    storageKey = 'theme',
    themes = colorSchemes,
    defaultTheme = enableSystem ? 'system' : 'light',
    attribute = 'class',
    renderScript,
    onChangeTheme,
    value = {
      dark: 't_dark',
      light: 't_light',
    },
    children,
  }) => {
    const [theme, setThemeState] = useState(() => getTheme(storageKey, defaultTheme))
    const [resolvedTheme, setResolvedTheme] = useState(() => getTheme(storageKey))
    const attrs = !value ? themes : Object.values(value)

    const handleChangeTheme = useCallbackRef(
      (theme: string, updateStorage = true, updateDOM = true) => {
        let name = value?.[theme] || theme

        if (updateStorage) {
          try {
            localStorage.setItem(storageKey, theme)
          } catch {
            // Unsupported
          }
        }

        if (theme === 'system' && enableSystem) {
          const resolved = getSystemTheme()
          name = value?.[resolved] || resolved
        }

        onChangeTheme?.(name.replace('t_', ''))

        if (updateDOM && typeof document !== 'undefined') {
          const d = document.documentElement
          if (attribute === 'class') {
            d.classList.remove(...attrs)
            d.classList.add(name)
          } else {
            d.setAttribute(attribute, name)
          }
        }
      }
    )

    const handleMediaQuery = useCallbackRef((e: MediaQueryList) => {
      const _ = getSystemTheme(e)
      const update = () => setResolvedTheme(_)
      if (disableTransitionOnChange) {
        update()
      } else {
        React.startTransition(() => update())
      }
      if (theme === 'system' && !forcedTheme) {
        handleChangeTheme(_, false)
      }
    })

    useLayoutEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return
      // Always listen to System preference
      const media = window.matchMedia(MEDIA)
      const change = () => handleMediaQuery(media)
      media.addEventListener('change', change)
      change()
      return () => media.removeEventListener('change', change)
    }, [handleMediaQuery])

    const set = useCallbackRef((newTheme: string) => {
      if (forcedTheme) {
        // when forcedTheme is active, block all updates to avoid desync
        return
      }
      handleChangeTheme(newTheme)
      setThemeState(newTheme)
    })

    // localStorage event handling
    useEffect(() => {
      if (typeof window === 'undefined') return
      const handleStorage = (e: StorageEvent) => {
        if (e.key !== storageKey) {
          return
        }
        // If default theme set, use it if localstorage === null (happens on local storage manual deletion)
        const theme = e.newValue || defaultTheme
        set(theme)
      }
      window.addEventListener('storage', handleStorage)
      return () => {
        window.removeEventListener('storage', handleStorage)
      }
    }, [defaultTheme, set, storageKey])

    // color-scheme handling
    useLayoutEffect(() => {
      if (!enableColorScheme) return

      const colorScheme =
        // If theme is forced to light or dark, use that
        forcedTheme && colorSchemes.includes(forcedTheme as 'light' | 'dark')
          ? forcedTheme
          : // If regular theme is light or dark
            theme && colorSchemes.includes(theme)
            ? theme
            : // If theme is system, use the resolved version
              theme === 'system'
              ? resolvedTheme || null
              : null

      // color-scheme tells browser how to render built-in elements like forms, scrollbars, etc.
      // if color-scheme is null, this will remove the property
      const userPrefers =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'

      const wePrefer = colorScheme || 'light'

      // avoid running this because it causes full page reflow
      if (typeof document !== 'undefined' && userPrefers !== wePrefer) {
        document.documentElement.style.setProperty('color-scheme', colorScheme)
      }
    }, [enableColorScheme, theme, resolvedTheme, forcedTheme])

    const toggle = useCallbackRef(() => {
      const order =
        resolvedTheme === 'dark'
          ? ['system', 'light', 'dark']
          : ['system', 'dark', 'light']
      const next = order[(order.indexOf(theme) + 1) % order.length]
      set(next)
    })

    const systemTheme = (enableSystem ? resolvedTheme : undefined) as
      | 'light'
      | 'dark'
      | undefined

    const contextValue = useMemo(() => {
      const value: UseThemeProps = {
        current: theme,
        set,
        toggle,
        forcedTheme,
        resolvedTheme: theme === 'system' ? resolvedTheme : theme,
        themes: enableSystem ? [...themes, 'system'] : (themes as string[]),
        systemTheme,
      } as const
      return value
    }, [
      theme,
      set,
      toggle,
      forcedTheme,
      resolvedTheme,
      enableSystem,
      themes,
      systemTheme,
    ])

    return (
      <ThemeSettingContext.Provider value={contextValue}>
        <ThemeScript
          {...{
            forcedTheme,
            storageKey,
            attribute,
            value,
            enableSystem,
            defaultTheme,
            attrs,
            renderScript,
          }}
        />
        {children}
      </ThemeSettingContext.Provider>
    )
  }
)

const subscribe = () => () => {}

const ThemeScript = memo(
  ({
    renderScript,
    ...options
  }: ThemeScriptOptions & { renderScript?: RenderScript }) => {
    // Match server markup during hydration. React never executes a script created
    // by a client-only mount, which already handles preferences in layout effects.
    const renderInline = React.useSyncExternalStore(
      subscribe,
      () => false,
      () => !renderScript
    )
    if (renderScript) return renderScript(themeScript(options))
    return renderInline
      ? createElementWithChildren('script', {}, themeScript(options))
      : null
  },
  (previous, next) => previous.forcedTheme === next.forcedTheme
)
