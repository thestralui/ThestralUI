/**
 * The one platform setup path for `@thestralui/core`: native base views, the element
 * layout/measure hooks, the react-native media driver, and the provider wrapper
 * that enables layout measurement.
 *
 * Importing this module runs `setupHooks` as a side effect. Both the regular root
 * (`@thestralui/core`) and the private `@thestralui/core/internal-runtime` entry import
 * it, so setup happens exactly once and import order never selects behavior.
 *
 * It reaches the shared runtime through `@thestralui/web/internal-runtime` rather than
 * the `@thestralui/web` root, so a frontend package that only needs setup does not also
 * pull in the regular inline-style frontend's public bindings.
 */
import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { isValidElement, useContext } from 'react'
import { useResponderEvents } from '@thestralui/react-native-use-responder-events'
import {
  measure,
  measureInWindow,
  measureLayout,
  enable,
  useElementLayout,
} from '@thestralui/use-element-layout'
import type {
  ThestralUIProviderProps,
  createThestralUI as createThestralUIWebType,
  setupHooks as setupWebHooks,
} from '@thestralui/web'
import {
  ThestralUIProvider as WebThestralUIProvider,
  createThestralUI as createThestralUIWeb,
  setupHooks,
} from '@thestralui/web/internal-runtime'
import { createOptimizedView } from './createOptimizedView'
import { getBaseViews } from './getBaseViews'
import { setupMedia } from './setupMedia'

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

// automate using the react native media driver
export const createThestralUI: typeof createThestralUIWebType = (conf) => {
  // Native reduced-motion queries use the media driver even when the app
  // has not configured any responsive breakpoints.
  if (process.env.THESTRALUI_TARGET === 'native' || conf.media)
    setupMedia(conf.media ?? {})
  return createThestralUIWeb(conf)
}

const baseViews = process.env.THESTRALUI_TARGET === 'native' ? getBaseViews() : undefined

// Forward responder events to the document bridge before stripping non-DOM props.
const nativeHostProp =
  /^(?:collapsable|focusable|accessible|accessibilityDisabled|on(?:Responder(?:End|Grant|Move|Reject|Release|Start|Terminate|TerminationRequest)|(?:Move|Scroll|SelectionChange|Start)ShouldSetResponder(?:Capture)?))$/

// setup internal hooks:

setupHooks({
  getBaseViews,

  setElementProps: (node) => {
    if (process.env.THESTRALUI_TARGET === 'web') {
      // web only
      if (node && !node['measure']) {
        node.measure = measure.bind(null, node)
        node.measureInWindow ||= measureInWindow.bind(null, node)
        node.measureLayout ||= measureLayout.bind(null, node)
      }
    }
  },

  usePropsTransform:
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
      : () => undefined,

  // attempt at properly fixing RN input, but <Pressable><TextInput /> just doesnt work on RN
  ...(process.env.THESTRALUI_TARGET === 'native' && {
    useChildren(elementType, children, viewProps) {
      // hook: read TextAncestor before ANY per-render branch — elementType and
      // isPassthrough change between renders (Adapt/Popover toggle passThrough)
      // and must not change the hook count. baseViews resolves once at module
      // load, so the TextAncestor presence branch is constant for the app's
      // lifetime (rules-of-hooks safe, same pattern as the isAndroid-gated
      // NativeMenuContext read in createComponent).
      const isInText = baseViews.TextAncestor
        ? // eslint-disable-next-line react-hooks/rules-of-hooks
          Boolean(useContext(baseViews.TextAncestor))
        : false

      if (process.env.NODE_ENV === 'test') {
        // test mode - just use regular views since optimizations cause weirdness
        return
      }

      if (elementType === baseViews.View && baseViews.TextAncestor) {
        // optimize view
        return createOptimizedView(children, viewProps, baseViews, isInText)
      }
    },
  }),
} satisfies Parameters<typeof setupWebHooks>[0])
