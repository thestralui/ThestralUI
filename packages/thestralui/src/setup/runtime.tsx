'use client'

import { installBindings } from './bindings'
import { installPlatformBindings } from './platform-bindings'
import { installHostBindings } from './host-bindings'
import { getRuntime } from '@thestralui/ui/runtime/runtime'
import { initialize } from './initialize'
import { measure, measureInWindow, measureLayout } from './layout/index'
import type {
  createThestralUI as createThestralUIWebType,
  setupHooks as setupWebHooks,
} from './styling/index'
import {
  createThestralUI as createThestralUIWeb,
  setupHooks,
} from './styling/internal-runtime'
import { getBaseViews } from './getBaseViews'
import { useChildren, usePropsTransform } from './provider'
import { setupMedia } from './setupMedia'

export { ThestralUIProvider } from './provider'

import { installThestralUIConfig as installConfig } from './createThestralUI'

function prepareRuntime() {
  installBindings()
  installPlatformBindings()
  installHostBindings()
  getRuntime().requestFrame =
    typeof requestAnimationFrame === 'function'
      ? (callback) => requestAnimationFrame(callback)
      : undefined
  initialize()
  installRenderer()
}

export const installThestralUIConfig: typeof installConfig = (config) => {
  prepareRuntime()
  return installConfig(config)
}

export const createThestralUI: typeof createThestralUIWebType = (conf) => {
  prepareRuntime()
  // Native reduced-motion queries use the media driver even when the app
  // has not configured any responsive breakpoints.
  if (process.env.THESTRALUI_TARGET === 'native' || conf.media)
    setupMedia(conf.media ?? {})
  return createThestralUIWeb(conf)
}

function installRenderer() {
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
}
