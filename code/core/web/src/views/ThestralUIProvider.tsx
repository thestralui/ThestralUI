'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { ClientOnly } from '@thestralui/use-did-finish-ssr'
import React, { useEffect } from 'react'
import { simpleHash } from '@thestralui/helpers'
import { getSetting } from '../config'
import { ThemeConfigContext, useThemeConfig } from '../contexts/ThemeConfigContext'
import { ComponentContext } from '../contexts/ComponentContext'
import { stopAccumulatingRules, styleNonce } from '../helpers/insertStyleRule'
import { useAccessibleLayout } from '../hooks/useAccessibleLayout'
import { updateMediaListeners } from '../hooks/useMedia'
import type {
  AnimationDriver,
  ThestralUIInternalConfig,
  ThestralUIProviderProps,
} from '../types'
import { ConfigRevisionCheck } from './ConfigRevisionCheck'
import { SafeAreaTracker } from './SafeAreaTracker'
import { ThestralUIRoot } from './ThestralUIRoot'
import { ThemeProvider } from './ThemeProvider'

const isProd = process.env.NODE_ENV === 'production'

// React retains a managed stylesheet after its provider unmounts. Reuse the
// initial resource for that configuration instead of appending another copy
// of every rule collected while the previous root was rendering.
const browserSheets = new WeakMap<ThestralUIInternalConfig, string>()

function initialStyles(config: ThestralUIInternalConfig) {
  if (typeof document === 'undefined' || styleNonce) return config.getCSS()
  let css = browserSheets.get(config)
  if (css === undefined) {
    css = config.getCSS()
    browserSheets.set(config, css)
  }
  return css
}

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
  const css = React.useMemo(
    () =>
      !process.env.THESTRALUI_DID_OUTPUT_CSS &&
      process.env.THESTRALUI_TARGET !== 'native' &&
      !disableInjectCSS
        ? initialStyles(resolved)
        : '',
    [resolved, disableInjectCSS]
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
