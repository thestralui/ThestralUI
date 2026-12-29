'use client'

import { useIsomorphicLayoutEffect } from '../constants/index'
import type { ReactNode, RefObject } from 'react'
import type {
  LayoutValue,
  MeasureInWindowCb,
  MeasureCb,
  WindowLayout,
} from '@thestralui/contracts/rendering/layout'
import {
  createBrowserLayout,
  getLayoutEvent,
  measureBrowserNode,
  getBoundingClientRectAsync as getBounds,
} from '@thestralui/web/rendering/layout'
import {
  createLayoutController,
  createUseElementLayout,
} from '@thestralui/ui/hooks/use-element-layout/index'

export type {
  LayoutValue,
  MeasureInWindowCb,
  MeasureCb,
  WindowLayout,
} from '@thestralui/contracts/rendering/layout'
type ThestralUIComponentStatePartial = { host?: any }

export type LayoutEvent = {
  nativeEvent: { layout: LayoutValue; target: any }
  timeStamp: number
}

const pretransformDimensionsEnabled = () =>
  (globalThis as any).__THESTRALUI_ONLAYOUT_PRETRANSFORM === true ||
  process.env.THESTRALUI_ONLAYOUT_PRETRANSFORM === '1'
const layout = createBrowserLayout(pretransformDimensionsEnabled)
export const LayoutMeasurementController: (props: {
  disable: boolean
  children: ReactNode
}) => ReactNode = createLayoutController(useIsomorphicLayoutEffect, layout)

const useObservedLayout = createUseElementLayout(useIsomorphicLayoutEffect, layout)

export function useElementLayout(
  ref: RefObject<ThestralUIComponentStatePartial>,
  onLayout?: ((e: LayoutEvent) => void) | null
): void {
  useObservedLayout(ref, onLayout)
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
) => LayoutEvent = (nodeRect, parentRect, node) =>
  getLayoutEvent(pretransformDimensionsEnabled, nodeRect, parentRect, node)

export const getBoundingClientRectAsync: (
  node: HTMLElement | null
) => Promise<DOMRectReadOnly | false> = getBounds
export const measureNode: (
  node: HTMLElement,
  relativeTo?: HTMLElement | null
) => Promise<null | LayoutValue> = (node, relativeTo) =>
  measureBrowserNode(pretransformDimensionsEnabled, node, relativeTo)

async function measureWithCallback(
  node: HTMLElement,
  callback: MeasureCb,
  relativeNode?: HTMLElement
) {
  const out = await measureNode(node, relativeNode)
  if (out) callback?.(out.x, out.y, out.width, out.height, out.pageX, out.pageY)
  return out
}

export const measure: (
  node: HTMLElement,
  callback: MeasureCb
) => Promise<LayoutValue | null> = measureWithCallback

export const createMeasure =
  (node: HTMLElement): ((callback: MeasureCb) => Promise<LayoutValue | null>) =>
  (callback: MeasureCb) =>
    measure(node, callback)

export const measureInWindow = (
  node: HTMLElement,
  callback: MeasureInWindowCb
): Promise<WindowLayout | null> =>
  measure(node, (_x, _y, width, height, pageX, pageY) =>
    callback?.(pageX, pageY, width, height)
  )

export const createMeasureInWindow =
  (node: HTMLElement): ((callback: MeasureInWindowCb) => Promise<WindowLayout | null>) =>
  (callback: MeasureInWindowCb) =>
    measureInWindow(node, callback)

export const measureLayout = (
  node: HTMLElement,
  relativeNode: HTMLElement,
  callback: MeasureCb
): Promise<LayoutValue | null> => measureWithCallback(node, callback, relativeNode)

export const createMeasureLayout =
  (
    node: HTMLElement
  ): ((relativeTo: HTMLElement, callback: MeasureCb) => Promise<LayoutValue | null>) =>
  (relativeTo: HTMLElement, callback: MeasureCb) =>
    measureLayout(node, relativeTo, callback)
