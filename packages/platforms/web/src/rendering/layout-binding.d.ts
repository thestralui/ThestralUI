// React Native Web consumes this client binding. The package entry combines
// the browser measurements with the React hook observing the same sessions.
import type { RefObject } from 'react'
import type { createBrowserLayout } from './layout'
import type { LayoutEvent } from './dom/types'

import type {
  MeasureCb,
  MeasureInWindowCb,
  WindowLayout,
} from '../../../../contracts/src/rendering/layout'
export type { MeasureCb, MeasureInWindowCb }

type NodeHost = Parameters<
  ReturnType<typeof createBrowserLayout>['registerLayoutNode']
>[0]
type Dimensions = ReturnType<typeof import('./layout').measureBrowserNode>
export function measure(node: NodeHost, callback: MeasureCb): Dimensions
export function measureInWindow(
  node: NodeHost,
  callback: MeasureInWindowCb
): Promise<WindowLayout | null>
export function createMeasure(node: NodeHost): (callback: MeasureCb) => Dimensions
export function createMeasureInWindow(
  node: NodeHost
): (callback: MeasureInWindowCb) => Promise<WindowLayout | null>
export function createMeasureLayout(
  node: NodeHost
): (relativeTo: NodeHost, callback: MeasureCb) => Dimensions
export function enable(): void
export function useElementLayout(
  ref: RefObject<{ host?: unknown }>,
  onLayout?: ((event: LayoutEvent) => void) | null
): void
