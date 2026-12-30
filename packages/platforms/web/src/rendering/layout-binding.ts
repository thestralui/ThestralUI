// React Native Web consumes this client binding. The package entry combines
// the browser measurements with the React hook observing the same sessions.
import type { RefObject } from 'react'
import type { createBrowserLayout } from './layout'
import type { LayoutEvent } from './dom/types'

import type {
  MeasureCb,
  MeasureInWindowCb,
  WindowLayout,
} from '@thestralui/contracts/rendering/layout'
export type { MeasureCb, MeasureInWindowCb }

type NodeHost = Parameters<
  ReturnType<typeof createBrowserLayout>['registerLayoutNode']
>[0]
type Dimensions = ReturnType<typeof import('./layout').measureBrowserNode>

export let measure: (node: NodeHost, callback: MeasureCb) => Dimensions

export let measureInWindow: (
  node: NodeHost,
  callback: MeasureInWindowCb
) => Promise<WindowLayout | null>

export let createMeasure: (node: NodeHost) => (callback: MeasureCb) => Dimensions

export let createMeasureInWindow: (
  node: NodeHost
) => (callback: MeasureInWindowCb) => Promise<WindowLayout | null>

export let createMeasureLayout: (
  node: NodeHost
) => (relativeTo: NodeHost, callback: MeasureCb) => Dimensions

export let enable: () => void

export let useElementLayout: (
  ref: RefObject<{ host?: unknown }>,
  onLayout?: ((event: LayoutEvent) => void) | null
) => void

export function bindWebRenderingLayoutBinding(host: {
  measure: typeof measure
  measureInWindow: typeof measureInWindow
  createMeasure: typeof createMeasure
  createMeasureInWindow: typeof createMeasureInWindow
  createMeasureLayout: typeof createMeasureLayout
  enable: typeof enable
  useElementLayout: typeof useElementLayout
}) {
  ;({
    measure,
    measureInWindow,
    createMeasure,
    createMeasureInWindow,
    createMeasureLayout,
    enable,
    useElementLayout,
  } = host)
}
