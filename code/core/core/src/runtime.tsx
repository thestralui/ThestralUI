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
import { measure, measureInWindow, measureLayout } from '@thestralui/use-element-layout'
import type {
  createThestralUI as createThestralUIWebType,
  setupHooks as setupWebHooks,
} from '@thestralui/web'
import {
  createThestralUI as createThestralUIWeb,
  setupHooks,
} from '@thestralui/web/internal-runtime'
import { getBaseViews } from './getBaseViews'
import { useChildren, usePropsTransform } from './runtimeHooks'
import { setupMedia } from './setupMedia'

export { ThestralUIProvider } from './runtimeHooks'

// automate using the react native media driver
export const createThestralUI: typeof createThestralUIWebType = (conf) => {
  // Native reduced-motion queries use the media driver even when the app
  // has not configured any responsive breakpoints.
  if (process.env.THESTRALUI_TARGET === 'native' || conf.media)
    setupMedia(conf.media ?? {})
  return createThestralUIWeb(conf)
}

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

  usePropsTransform,
  ...(process.env.THESTRALUI_TARGET === 'native' && { useChildren }),
} satisfies Parameters<typeof setupWebHooks>[0])
