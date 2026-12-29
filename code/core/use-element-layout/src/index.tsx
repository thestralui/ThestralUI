'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import type { ReactNode, RefObject } from 'react'
import type {
  LayoutValue,
  MeasureInWindowCb,
  MeasureCb,
  WindowLayout,
} from './contracts/layout'
import { createBrowserLayout } from './browserLayout'
import { createLayoutHooks } from './useElementLayout'

export type {
  LayoutValue,
  MeasureInWindowCb,
  MeasureCb,
  WindowLayout,
} from './contracts/layout'
type ThestralUIComponentStatePartial = { host?: any }

export type LayoutEvent = {
  nativeEvent: { layout: LayoutValue; target: any }
  timeStamp: number
}

const layout = createBrowserLayout(
  () =>
    (globalThis as any).__THESTRALUI_ONLAYOUT_PRETRANSFORM === true ||
    process.env.THESTRALUI_ONLAYOUT_PRETRANSFORM === '1'
)
const hooks = createLayoutHooks(useIsomorphicLayoutEffect, layout)
export const LayoutMeasurementController: (props: {
  disable: boolean
  children: ReactNode
}) => ReactNode = hooks.LayoutMeasurementController

export function useElementLayout(
  ref: RefObject<ThestralUIComponentStatePartial>,
  onLayout?: ((e: LayoutEvent) => void) | null
): void {
  hooks.useElementLayout(ref, onLayout)
}

export function enable(): void {
  layout.enable(typeof document === 'undefined' ? undefined : document)
}

export function registerLayoutNode(
  node: HTMLElement,
  onChange: () => void,
  disableKey = ''
): () => void {
  return layout.registerLayoutNode(node, onChange, disableKey)
}

export const getElementLayoutEvent: (
  nodeRect: DOMRectReadOnly,
  parentRect: DOMRectReadOnly,
  node?: HTMLElement
) => LayoutEvent = layout.getElementLayoutEvent
export const getBoundingClientRectAsync: (
  node: HTMLElement | null
) => Promise<DOMRectReadOnly | false> = layout.getBoundingClientRectAsync
export const measureNode: (
  node: HTMLElement,
  relativeTo?: HTMLElement | null
) => Promise<null | LayoutValue> = layout.measureNode
export const measure: (
  node: HTMLElement,
  callback: MeasureCb
) => Promise<LayoutValue | null> = layout.measure
export const createMeasure: (
  node: HTMLElement
) => (callback: MeasureCb) => Promise<LayoutValue | null> = layout.createMeasure
export const measureInWindow: (
  node: HTMLElement,
  callback: MeasureInWindowCb
) => Promise<WindowLayout | null> = layout.measureInWindow
export const createMeasureInWindow: (
  node: HTMLElement
) => (callback: MeasureInWindowCb) => Promise<WindowLayout | null> =
  layout.createMeasureInWindow
export const measureLayout: (
  node: HTMLElement,
  relativeNode: HTMLElement,
  callback: MeasureCb
) => Promise<LayoutValue | null> = layout.measureLayout
export const createMeasureLayout: (
  node: HTMLElement
) => (relativeTo: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null> =
  layout.createMeasureLayout
