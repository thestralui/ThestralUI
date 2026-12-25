'use client'

import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import {
  createContext,
  useContext,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react'

type LayoutSubscription = {
  onLayout: (event: LayoutEvent) => void
  disableKey: string
  previous?: {
    rect: DOMRectReadOnly
    parentRect: DOMRectReadOnly
    layout: LayoutValue
  }
}
const observedNodes = new Map<HTMLElement, Set<LayoutSubscription>>()
let sizeObserver: ResizeObserver | undefined

const pretransformDimensionsEnabled = () =>
  (globalThis as any).__THESTRALUI_ONLAYOUT_PRETRANSFORM === true ||
  process.env.THESTRALUI_ONLAYOUT_PRETRANSFORM === '1'

const isDebugLayout = () =>
  typeof window !== 'undefined' && window.location?.search?.includes('__tamaDebugLayout')

const disabledScopes = new Set<string>()
const DisableLayoutContextKey = createContext<string>('')

const canObservePosition = typeof IntersectionObserver !== 'undefined'

export const LayoutMeasurementController = ({
  disable,
  children,
}: {
  disable: boolean
  children: ReactNode
}): ReactNode => {
  const id = useId()
  useIsomorphicLayoutEffect(() => {
    if (!disable) return
    disabledScopes.add(id)
    return () => {
      disabledScopes.delete(id)
      measureOnNextFrame?.()
    }
  }, [disable, id])

  return (
    <DisableLayoutContextKey.Provider value={id}>
      {children}
    </DisableLayoutContextKey.Provider>
  )
}

type ThestralUIComponentStatePartial = { host?: any }
let resumeLayoutLoop: ((firstNode: boolean) => void) | undefined
let releaseLayoutWork: (() => void) | undefined
let measureOnNextFrame: (() => void) | undefined

export type LayoutValue = {
  x: number
  y: number
  width: number
  height: number
  pageX: number
  pageY: number
}

export type LayoutEvent = {
  nativeEvent: { layout: LayoutValue; target: any }
  timeStamp: number
}

let avoidUpdates = true
const queuedUpdates = new Map<LayoutSubscription, LayoutEvent>()

export function enable(): void {
  if (avoidUpdates) {
    avoidUpdates = false
    queuedUpdates.forEach((event, owner) => owner.onLayout(event))
    queuedUpdates.clear()
  }
}

function rectsEqual(a: DOMRectReadOnly, b: DOMRectReadOnly): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

function hasActiveSubscription(owners: Set<LayoutSubscription> | undefined) {
  if (owners) {
    for (const owner of owners) {
      if (!disabledScopes.has(owner.disableKey)) return true
    }
  }
  return false
}

function initializeLayoutObservers() {
  if (process.env.THESTRALUI_TARGET !== 'web' || !canObservePosition || resumeLayoutLoop)
    return

  const BoundingRects = new WeakMap<Element, DOMRectReadOnly>()
  // A pending position sample can be older than a size already delivered to a host.
  const sizeReadAt = new WeakMap<Element, number>()
  function readSize(node: HTMLElement, time: number) {
    const rect = node.getBoundingClientRect()
    sizeReadAt.set(node, time)
    BoundingRects.set(node, rect)
    return rect
  }

  if (typeof ResizeObserver !== 'undefined') {
    sizeObserver = new ResizeObserver((entries) => {
      if (document.hidden) return
      for (const { target } of entries) {
        if (
          !(target instanceof HTMLElement) ||
          !hasActiveSubscription(observedNodes.get(target))
        )
          continue
        const parent = target.parentElement
        if (!parent) continue
        const time = performance.now()
        emitLayoutIfChanged(target, readSize(target, time), readSize(parent, time))
      }
    })
  }
  let finishPositionSample: ((delay?: number) => void) | undefined
  let rectFetchStartTime = 0

  const positionObserver = new IntersectionObserver((entries) => {
    if (!finishPositionSample) return
    const delay = Math.round(performance.now() - rectFetchStartTime)
    for (const entry of entries) {
      if (entry.time > (sizeReadAt.get(entry.target) ?? -Infinity)) {
        BoundingRects.set(entry.target, entry.boundingClientRect)
      }
    }
    if (process.env.NODE_ENV === 'development' && isDebugLayout() && delay > 50) {
      console.warn('[onLayout-io-delay]', delay + 'ms', entries.length, 'entries')
    }
    finishPositionSample(delay)
  })

  function updateLayoutIfChanged(node: HTMLElement) {
    const nodeRect = BoundingRects.get(node)
    // A detached node's null parent has no entry in the weak map.
    const parentRect = BoundingRects.get(node.parentElement!)
    if (nodeRect && parentRect) emitLayoutIfChanged(node, nodeRect, parentRect)
  }

  const BASE_SKIP_FRAMES = Number(process.env.THESTRALUI_LAYOUT_FRAME_SKIP || 10)
  const MAX_SKIP_FRAMES = 20
  const FRAME_MS = 1000 / 60
  let skipFrames = BASE_SKIP_FRAMES
  let frameScheduled = false
  let frameId: number | undefined
  let waitTimer: ReturnType<typeof setTimeout> | undefined
  // the next measurement skips the wait: the first one, and one asked for by
  // measureOnNextFrame, even while another is in flight
  let measureSoon = true

  // wait out the skipped frames on a timer, then measure in one animation frame. a frame
  // callback on every frame keeps the browser producing main frames (style, paint, and a
  // restyle of every running css animation) even when nothing on the page changes
  function scheduleLayoutFrame() {
    if (frameScheduled || !observedNodes.size || document.hidden) return
    frameScheduled = true
    waitTimer = setTimeout(
      () => {
        waitTimer = undefined
        if (typeof requestAnimationFrame === 'function')
          frameId = requestAnimationFrame(layoutOnAnimationFrame)
        else layoutOnAnimationFrame()
      },
      measureSoon ? 0 : skipFrames * FRAME_MS
    )
    measureSoon = false
  }

  function layoutOnAnimationFrame() {
    frameId = undefined
    const activeNodes: HTMLElement[] = []
    const targets = new Set<HTMLElement>()

    for (const [node, owners] of observedNodes) {
      const parentElement = node.parentElement
      if (!(parentElement instanceof HTMLElement)) {
        for (const owner of owners) releaseLayoutNode(node, owner)
        continue
      }
      if (!hasActiveSubscription(owners)) continue
      activeNodes.push(node)
      targets.add(node)
      targets.add(parentElement)
    }

    if (activeNodes.length) {
      rectFetchStartTime = performance.now()
      for (const target of targets) positionObserver.observe(target)

      finishPositionSample = (delay) => {
        for (const target of targets) positionObserver.unobserve(target)
        positionObserver.takeRecords?.()
        finishPositionSample = undefined
        if (delay === undefined) return
        if (delay > 50) {
          skipFrames = Math.min(skipFrames + 2, MAX_SKIP_FRAMES)
        } else if (delay < 20) {
          skipFrames = Math.max(skipFrames - 1, BASE_SKIP_FRAMES)
        }
        frameScheduled = false
        for (const node of activeNodes) updateLayoutIfChanged(node)
        scheduleLayoutFrame()
      }
      return
    }

    frameScheduled = false
  }

  function stopLayoutFrame() {
    clearTimeout(waitTimer)
    waitTimer = undefined
    if (frameId !== undefined) cancelAnimationFrame(frameId)
    frameId = undefined
    finishPositionSample?.()
    frameScheduled = false
    measureSoon = true
  }

  function onVisibilityChange() {
    if (document.hidden) stopLayoutFrame()
    else scheduleLayoutFrame()
  }

  releaseLayoutWork = () => {
    if (!observedNodes.size) {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    } else if (!finishPositionSample) return
    // The outstanding sample also observes parents. Release its whole batch before detach.
    stopLayoutFrame()
    scheduleLayoutFrame()
  }

  resumeLayoutLoop = (firstNode) => {
    if (firstNode) document.addEventListener('visibilitychange', onVisibilityChange)
    scheduleLayoutFrame()
  }
  measureOnNextFrame = () => {
    if (waitTimer !== undefined) stopLayoutFrame()
    measureSoon = true
    scheduleLayoutFrame()
  }
}

export const getElementLayoutEvent = (
  nodeRect: DOMRectReadOnly,
  parentRect: DOMRectReadOnly,
  node?: HTMLElement
): LayoutEvent => ({
  nativeEvent: {
    layout: getRelativeDimensions(nodeRect, parentRect, node),
    target: nodeRect,
  },
  timeStamp: Date.now(),
})

const getRelativeDimensions = (
  a: DOMRectReadOnly,
  b: DOMRectReadOnly,
  aNode?: HTMLElement
) => {
  const unscaled = aNode && pretransformDimensionsEnabled()
  return {
    x: a.left - b.left,
    y: a.top - b.top,
    width: unscaled ? aNode.offsetWidth : a.width,
    height: unscaled ? aNode.offsetHeight : a.height,
    pageX: a.left,
    pageY: a.top,
  }
}

function emitLayoutIfChanged(
  node: HTMLElement,
  nodeRect: DOMRectReadOnly,
  parentRect: DOMRectReadOnly,
  initial?: LayoutSubscription
) {
  observedNodes.get(node)?.forEach((owner) => {
    if (typeof owner.onLayout !== 'function') return
    if (initial ? owner !== initial : disabledScopes.has(owner.disableKey)) return
    const previous = owner.previous
    if (
      !initial &&
      previous &&
      rectsEqual(previous.rect, nodeRect) &&
      rectsEqual(previous.parentRect, parentRect) &&
      (!pretransformDimensionsEnabled() ||
        (previous.layout.width === node.offsetWidth &&
          previous.layout.height === node.offsetHeight))
    )
      return

    const event = getElementLayoutEvent(nodeRect, parentRect, node)
    owner.previous = { rect: nodeRect, parentRect, layout: event.nativeEvent.layout }
    if (!initial && avoidUpdates) queuedUpdates.set(owner, event)
    else owner.onLayout(event)
  })
}

function observeLayoutNode(node: HTMLElement, owner: LayoutSubscription) {
  const firstNode = !observedNodes.size
  let owners = observedNodes.get(node)
  if (!owners) {
    initializeLayoutObservers()
    observedNodes.set(node, (owners = new Set()))
    sizeObserver?.observe(node, { box: 'border-box' })
  }
  owners.add(owner)
  resumeLayoutLoop?.(firstNode)
  return () => releaseLayoutNode(node, owner)
}

function releaseLayoutNode(node: HTMLElement, owner: LayoutSubscription) {
  const owners = observedNodes.get(node)
  if (!owners?.delete(owner)) return
  queuedUpdates.delete(owner)
  if (!owners.size) {
    observedNodes.delete(node)
    sizeObserver?.unobserve(node)
    releaseLayoutWork?.()
  }
}

export function registerLayoutNode(
  node: HTMLElement,
  onChange: () => void,
  disableKey = ''
): () => void {
  return observeLayoutNode(node, { onLayout: onChange, disableKey })
}

export function useElementLayout(
  ref: RefObject<ThestralUIComponentStatePartial>,
  onLayout?: ((e: LayoutEvent) => void) | null
): void {
  const disableKey = useContext(DisableLayoutContextKey)
  const active = useRef<LayoutSubscription | null>(null)
  useIsomorphicLayoutEffect(() => {
    const owner = active.current
    if (owner && onLayout) {
      owner.onLayout = onLayout
      owner.disableKey = disableKey
    }
  })

  useIsomorphicLayoutEffect(() => {
    const node = ref.current?.host
    if (!onLayout || typeof HTMLElement === 'undefined' || !(node instanceof HTMLElement))
      return
    const owner = { onLayout, disableKey }
    active.current = owner
    const release = observeLayoutNode(node, owner)
    const parent = node.parentElement
    if (parent) {
      emitLayoutIfChanged(
        node,
        node.getBoundingClientRect(),
        parent.getBoundingClientRect(),
        owner
      )
    }
    return () => {
      active.current = null
      release()
    }
  }, [ref, !!onLayout])
}

export const getBoundingClientRectAsync = (
  node: HTMLElement | null
): Promise<DOMRectReadOnly | false> =>
  new Promise((res) => {
    if (node?.nodeType !== 1 || typeof IntersectionObserver === 'undefined') {
      res(false)
      return
    }
    const io = new IntersectionObserver((entries) => {
      io.disconnect()
      res(entries[0].boundingClientRect)
    })
    io.observe(node)
  })

export const measureNode = async (
  node: HTMLElement,
  relativeTo?: HTMLElement | null
): Promise<null | LayoutValue> => {
  const relativeNode = relativeTo || node?.parentElement
  if (typeof HTMLElement !== 'undefined' && relativeNode instanceof HTMLElement) {
    const [nodeDim, relativeNodeDim] = await Promise.all(
      [node, relativeNode].map(getBoundingClientRectAsync)
    )
    if (relativeNodeDim && nodeDim) {
      return getRelativeDimensions(nodeDim, relativeNodeDim, node)
    }
  }
  return null
}

export type MeasureInWindowCb = (
  x: number,
  y: number,
  width: number,
  height: number
) => void
export type MeasureCb = (
  x: number,
  y: number,
  width: number,
  height: number,
  pageX: number,
  pageY: number
) => void
export type WindowLayout = { pageX: number; pageY: number; width: number; height: number }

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
