'use client'

import { useIsomorphicLayoutEffect } from '../../runtime/environment'
import { NativeHostRoot } from '../../runtime/ports/control-labels'
import { getGestures } from '../../runtime/runtime'
import { ClientOnly } from '../../runtime/hydration'
import React, { useEffect } from 'react'
import { simpleHash } from '@thestralui/core/style/hash'
import { getSetting } from '../config'
import { getThemeConfigContext, useThemeConfig } from '../ThemeConfigContext'
import { ComponentContext } from '../ComponentContext'
import { stopAccumulatingRules } from '../../runtime/ports/styleOutput'
import { getStyleNonce } from '../../runtime/ports/requestStore'
import { initialStyles } from '../../runtime/ports/themeStyles'
import { useAccessibleLayout } from '../media/useAccessibleLayout'
import { updateMediaListeners } from '../media/useMedia'
import type { AnimationDriver, ThestralUIProviderProps } from '../types/types'
import { ConfigRevisionCheck } from './ConfigRevisionCheck'
import { SafeAreaTracker } from '../../runtime/ports/SafeAreaTracker'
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
  if (process.env.THESTRALUI_TARGET === 'native') {
    const gestures = getGestures()
    gestures.freeze ??= {
      frozen: true,
      enabled: gestures.press.enabled,
      warned: false,
    }
  }

  const ThemeConfigContext = getThemeConfigContext()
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

  if (process.env.THESTRALUI_TARGET === 'native') {
    contents = <NativeHostRoot>{contents}</NativeHostRoot>
  }

  const disableSSR =
    process.env.THESTRALUI_TARGET === 'native'
      ? getSetting('disableSSR')
      : resolved.settings.disableSSR
  if (disableSSR) {
    // never changes so conditional render fine, no re-parenting risk
    contents = <ClientOnly enabled>{contents}</ClientOnly>
  }

  // The provider owns the initial stylesheet for this configuration.
  // Mounted runtime rules have their own insertion and cleanup lifecycle.
  const styleNonce = process.env.THESTRALUI_TARGET === 'native' ? '' : getStyleNonce()
  const css = React.useMemo(
    () =>
      !process.env.THESTRALUI_DID_OUTPUT_CSS &&
      process.env.THESTRALUI_TARGET !== 'native' &&
      !disableInjectCSS
        ? initialStyles(resolved, styleNonce)
        : '',
    [resolved, disableInjectCSS, styleNonce]
  )
  return (
    <>
      {css && (
        <style
          nonce={styleNonce || undefined}
          // React-managed resources omit the nonce unless the renderer also supplies it.
          {...(!styleNonce && {
            precedence: 'default',
            href: 'thestralui-css-' + simpleHash(css, 'strict'),
          })}
          key="thestralui-css"
        >
          {css}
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
