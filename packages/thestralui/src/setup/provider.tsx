'use client'

import { useIsomorphicLayoutEffect } from './constants/index'
import { isValidElement, use } from 'react'
import { useResponderEvents } from '@thestralui/web/input/responder/index'
import { enable, useElementLayout } from './layout/index'
import type {
  ThestralUIProviderProps,
  setupHooks as setupWebHooks,
} from './styling/index'
import { ThestralUIProvider as WebThestralUIProvider } from './styling/internal-runtime'
import { createOptimizedView } from './createOptimizedView'
import { getBaseViews } from './getBaseViews'
import { bindPropsTransform, bindChildren } from '@thestralui/ui/runtime/hostHooks'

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
    ? /* @__PURE__ */ bindPropsTransform(
        isValidElement,
        useElementLayout,
        useResponderEvents
      )
    : () => undefined

export const useChildren: NonNullable<RuntimeHooks['useChildren']> =
  /* @__PURE__ */ bindChildren(
    baseViews,
    use,
    createOptimizedView,
    () => process.env.NODE_ENV === 'test'
  )
