'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { ClientOnly } from '@thestralui/use-did-finish-ssr'
import React, { useEffect } from 'react'
import { getSetting } from '../config'
import { ThemeConfigContext, useThemeConfig } from '../contexts/ThemeConfigContext'
import { ComponentContext } from '../contexts/ComponentContext'
import { stopAccumulatingRules, styleNonce } from '../helpers/insertStyleRule'
import { useAccessibleLayout } from '../hooks/useAccessibleLayout'
import { updateMediaListeners } from '../hooks/useMedia'
import type { AnimationDriver, ThestralUIProviderProps } from '../types'
import { ConfigRevisionCheck } from './ConfigRevisionCheck'
import { SafeAreaTracker } from './SafeAreaTracker'
import { ThestralUIRoot } from './ThestralUIRoot'
import { ThemeProvider } from './ThemeProvider'

const isProd = process.env.NODE_ENV === 'production'

export function ThestralUIProvider({
  children,
  disableInjectCSS,
  config,
  className,
  defaultTheme: defaultThemeProp,
  insets,
  isSubtreeRoot,
}: ThestralUIProviderProps) {
  const inherited = useThemeConfig()
  const resolved = config ?? inherited
  const defaultTheme = React.useMemo(
    () =>
      defaultThemeProp && defaultThemeProp in resolved.themes
        ? defaultThemeProp
        : Object.keys(resolved.themes)[0] || 'light',
    [resolved.themes, defaultThemeProp]
  )
  useIsomorphicLayoutEffect(() => {
    updateMediaListeners()
    if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
      return stopAccumulatingRules()
    }
  }, [])

  const { top, right, bottom, left } = insets ?? {}
  const memoizedInsets = React.useMemo(
    () =>
      top === undefined ||
      right === undefined ||
      bottom === undefined ||
      left === undefined
        ? undefined
        : { top, right, bottom, left },
    [top, right, bottom, left]
  )

  const largeText = useAccessibleLayout()
  const parent = React.useContext(ComponentContext)
  const drivers = resolved.animationDrivers
  const configuredAnimationDriver = resolved.animations as AnimationDriver | undefined
  const defaultAnimationDriver =
    !configuredAnimationDriver || configuredAnimationDriver.isStub
      ? null
      : configuredAnimationDriver

  useEffect(() => {
    const configured = new Set([defaultAnimationDriver, ...Object.values(drivers ?? {})])
    for (const driver of configured) {
      if (driver && !driver.isStub) (driver as AnimationDriver).onMount?.()
    }
  }, [defaultAnimationDriver, drivers])

  let contents = (
    <ComponentContext.Provider
      {...parent}
      animationDriver={defaultAnimationDriver}
      insets={memoizedInsets ?? parent.insets}
      largeText={largeText}
    >
      <ThemeConfigContext.Provider value={resolved}>
        <ThemeProvider
          defaultTheme={defaultTheme}
          className={className}
          isSubtreeRoot={isSubtreeRoot}
        >
          <ThestralUIRoot theme={defaultTheme} isRootRoot>
            {children}
          </ThestralUIRoot>
        </ThemeProvider>
      </ThemeConfigContext.Provider>
    </ComponentContext.Provider>
  )

  if (getSetting('disableSSR')) {
    // never changes so conditional render fine, no re-parenting risk
    contents = <ClientOnly enabled>{contents}</ClientOnly>
  }

  return (
    <>
      {!process.env.THESTRALUI_DID_OUTPUT_CSS &&
        process.env.THESTRALUI_TARGET !== 'native' &&
        config &&
        !disableInjectCSS && (
          <style
            nonce={styleNonce || undefined}
            // React-managed resources omit the nonce unless the renderer also supplies it.
            {...(!styleNonce && { precedence: 'default', href: 'thestralui-css' })}
            key="thestralui-css"
          >
            {config.getCSS()}
          </style>
        )}

      {!isProd &&
        process.env.NODE_ENV !== 'production' &&
        process.env.THESTRALUI_TARGET !== 'native' &&
        config && <ConfigRevisionCheck config={config} />}
      <SafeAreaTracker />
      {contents}
    </>
  )
}
