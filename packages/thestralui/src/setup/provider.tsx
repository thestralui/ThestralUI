'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { isValidElement, use } from 'react'
import { useResponderEvents } from '@thestralui/react-native-use-responder-events'
import { enable, useElementLayout } from '@thestralui/use-element-layout'
import type {
  ThestralUIProviderProps,
  setupHooks as setupWebHooks,
} from '@thestralui/web'
import { ThestralUIProvider as WebThestralUIProvider } from '@thestralui/web/internal-runtime'
import { createOptimizedView } from './createOptimizedView'
import { getBaseViews } from './getBaseViews'
import { bindPropsTransform, bindChildren } from './hostHooks'

type RuntimeHooks = Parameters<typeof setupWebHooks>[0]

// adds useElementLayout enable
export const ThestralUIProvider = (props: ThestralUIProviderProps) => {
  useIsomorphicLayoutEffect(() => {
    enable()
  }, [])

  return <WebThestralUIProvider {...props} />
}

const baseViews = process.env.THESTRALUI_TARGET === 'native' ? getBaseViews() : undefined

export const usePropsTransform: NonNullable<RuntimeHooks['usePropsTransform']> =
  process.env.THESTRALUI_TARGET === 'web'
    ? bindPropsTransform(isValidElement, useElementLayout, useResponderEvents)
    : () => undefined

export const useChildren: NonNullable<RuntimeHooks['useChildren']> =
  /* @__PURE__ */ bindChildren(
    baseViews,
    use,
    createOptimizedView,
    () => process.env.NODE_ENV === 'test'
  )
