import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { ClientOnly } from '@thestralui/use-did-finish-ssr'
import React, { useEffect } from 'react'
import { getConfig, getSetting } from '../config'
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
  // fall back to first theme when defaultTheme is null/undefined
  // (e.g. useColorScheme() returns null on first render in RN 0.83+)
  const defaultTheme = React.useMemo(
    () => defaultThemeProp || Object.keys(config?.themes ?? {})[0] || 'light',
    [config, defaultThemeProp]
  )
  useIsomorphicLayoutEffect(() => {
    updateMediaListeners()
    if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
      return stopAccumulatingRules()
    }
  }, [])

  const memoizedInsets = React.useMemo(
    () => insets,
    [insets?.top, insets?.right, insets?.bottom, insets?.left]
  )

  const largeText = useAccessibleLayout()
  const parent = React.useContext(ComponentContext)
  const resolved = config ?? getConfig()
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
      androidMenuHold={parent.androidMenuHold}
      animationDriver={defaultAnimationDriver}
      insets={memoizedInsets}
      largeText={largeText}
    >
      <ThemeProvider
        defaultTheme={defaultTheme}
        className={className}
        isSubtreeRoot={isSubtreeRoot}
      >
        <ThestralUIRoot theme={defaultTheme} isRootRoot>
          {children}
        </ThestralUIRoot>
      </ThemeProvider>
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
