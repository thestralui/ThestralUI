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

type GestureEnabledFreezeState = {
  frozen: boolean
  enabled: boolean
  warned: boolean
}

const GESTURE_STATE_KEY = '__thestralui_gesture__'
const GESTURE_ENABLED_FREEZE_KEY = '__thestralui_gesture_enabled_freeze__'

function freezeGestureHandlerEnabledMode() {
  const g = globalThis as typeof globalThis & {
    [GESTURE_STATE_KEY]?: { enabled?: boolean }
    [GESTURE_ENABLED_FREEZE_KEY]?: GestureEnabledFreezeState
  }

  const freezeState = (g[GESTURE_ENABLED_FREEZE_KEY] ??= {
    frozen: false,
    enabled: false,
    warned: false,
  })

  if (freezeState.frozen) {
    return
  }

  freezeState.frozen = true
  freezeState.enabled = Boolean(g[GESTURE_STATE_KEY]?.enabled)
  freezeState.warned = false
}

// adds useElementLayout enable
export const ThestralUIProvider = (props: ThestralUIProviderProps) => {
  if (process.env.THESTRALUI_TARGET === 'native') {
    freezeGestureHandlerEnabledMode()
  }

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

export const useChildren: NonNullable<RuntimeHooks['useChildren']> = bindChildren(
  baseViews,
  use,
  createOptimizedView,
  () => process.env.NODE_ENV === 'test'
)
