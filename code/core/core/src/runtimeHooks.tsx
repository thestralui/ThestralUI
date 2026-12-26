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

// Forward responder events to the document bridge before stripping non-DOM props.
const nativeHostProp =
  /^(?:collapsable|focusable|accessible|accessibilityDisabled|on(?:Responder(?:End|Grant|Move|Reject|Release|Start|Terminate|TerminationRequest)|(?:Move|Scroll|SelectionChange|Start)ShouldSetResponder(?:Capture)?))$/

export const usePropsTransform: NonNullable<RuntimeHooks['usePropsTransform']> =
  process.env.THESTRALUI_TARGET === 'web'
    ? function usePropsTransform(elementType, propsIn, stateRef) {
        // A JSX render target is cloned after this hook runs. Subscribe
        // to its layout here, just as we do for a string host.
        const tag = isValidElement(elementType) ? elementType.type : elementType
        const domProps = typeof tag === 'string' && propsIn

        const { onLayout, hrefAttrs, ...plainDOMProps } = domProps || {}
        useElementLayout(stateRef, onLayout)
        useResponderEvents(stateRef, domProps || undefined)
        if (!domProps) return

        for (const key in plainDOMProps) {
          if (nativeHostProp.test(key)) delete plainDOMProps[key]
        }
        // TODO move into getSplitStyles
        if (plainDOMProps.href && hrefAttrs) {
          const { download, rel, target } = hrefAttrs
          if (download != null) {
            plainDOMProps.download = download
          }
          if (rel) {
            plainDOMProps.rel = rel
          }
          if (typeof target === 'string') {
            plainDOMProps.target = target[0] === '_' ? target : `_${target}`
          }
        }
        return plainDOMProps
      }
    : () => undefined

export const useChildren: NonNullable<RuntimeHooks['useChildren']> = (
  elementType,
  children,
  viewProps
) => {
  // React.use can read an optional context without changing hook order.
  const isInText = baseViews.TextAncestor ? Boolean(use(baseViews.TextAncestor)) : false

  if (process.env.NODE_ENV === 'test') {
    // test mode - just use regular views since optimizations cause weirdness
    return
  }

  if (elementType === baseViews.View && baseViews.TextAncestor) {
    // optimize view
    return createOptimizedView(children, viewProps, baseViews, isInText)
  }
}
