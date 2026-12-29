// React Native Web consumes this client binding. The package entry combines
// the browser measurements with the React hook observing the same sessions.
import type { RefObject } from 'react'
import type { createBrowserLayout } from './layout'
import type { LayoutEvent } from './dom/types'

type Layout = ReturnType<typeof createBrowserLayout>
export type {
  MeasureCb,
  MeasureInWindowCb,
} from '../../../../contracts/src/rendering/layout'
export const measure: Layout['measure']
export const measureInWindow: Layout['measureInWindow']
export const createMeasure: Layout['createMeasure']
export const createMeasureInWindow: Layout['createMeasureInWindow']
export const createMeasureLayout: Layout['createMeasureLayout']
export function enable(): void
export function useElementLayout(
  ref: RefObject<{ host?: unknown }>,
  onLayout?: ((event: LayoutEvent) => void) | null
): void
