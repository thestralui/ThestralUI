'use client'

import { useIsomorphicLayoutEffect } from '../environment/constants'
import type { LayoutValue } from '../../../../contracts/src/rendering/layout'
export type { LayoutValue } from '../../../../contracts/src/rendering/layout'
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
type LayoutDocument = HTMLElement['ownerDocument']
const sessions = new WeakMap<LayoutDocument, ReturnType<typeof createLayoutSession>>()

const pretransformDimensionsEnabled = () =>
  (globalThis as any).__THESTRALUI_ONLAYOUT_PRETRANSFORM === true ||
  process.env.THESTRALUI_ONLAYOUT_PRETRANSFORM === '1'

// A disabled scope may contain portals. Wake only the documents whose
// measurement loop paused for that scope.
const disabledScopes = new Map<string, Set<() => void>>()
const DisableLayoutContextKey = createContext<string>('')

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
    const resume = new Set<() => void>()
    disabledScopes.set(id, resume)
    return () => {
      disabledScopes.delete(id)
      resume.forEach((measure) => measure())
    }
  }, [disable, id])

  return (
    <DisableLayoutContextKey.Provider value={id}>
      {children}
    </DisableLayoutContextKey.Provider>
  )
}

type ThestralUIComponentStatePartial = { host?: any }

export type LayoutEvent = {
  nativeEvent: { layout: LayoutValue; target: any }
  timeStamp: number
}

// Existing provider and imperative callers can request a fresh sample.
// Observation itself lasts exactly as long as the registered nodes.
export function enable(): void {
  if (typeof document !== 'undefined') sessions.get(document)?.measureOnNextFrame()
}

function rectsEqual(a: DOMRectReadOnly, b: DOMRectReadOnly): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

function createLayoutSession(doc: LayoutDocument) {
  const view = doc.defaultView!
  const observedNodes = new Map<HTMLElement, Set<LayoutSubscription>>()
  function hasActiveSubscription(owners: Set<LayoutSubscription> | undefined) {
    if (owners) {
      for (const owner of owners) {
        const resume = disabledScopes.get(owner.disableKey)
        if (!resume) return true
        resume.add(measureOnNextFrame)
      }
    }
    return false
  }

  const BoundingRects = new WeakMap<Element, DOMRectReadOnly>()
  // A pending position sample can be older than a size already delivered to a host.
  const sizeReadAt = new WeakMap<Element, number>()
  function measure(node: HTMLElement, initial?: LayoutSubscription) {
    const parent = node.parentElement
    if (!parent) return
    const time = performance.now()
    function read(target: HTMLElement) {
      const rect = target.getBoundingClientRect()
      sizeReadAt.set(target, time)
      BoundingRects.set(target, rect)
      return rect
    }
    emitLayoutIfChanged(node, read(node), read(parent), initial)
  }
  const sizeObserver =
    view.ResizeObserver &&
    new view.ResizeObserver((entries) => {
      if (doc.hidden) return
      for (const { target } of entries) {
        // Only registered layout hosts are observed, never their parents.
        const node = target as HTMLElement
        if (hasActiveSubscription(observedNodes.get(node))) measure(node)
      }
    })
  let finishPositionSample: ((delay?: number) => void) | undefined
  let rectFetchStartTime = 0

  const positionObserver =
    view.IntersectionObserver &&
    new view.IntersectionObserver((entries) => {
      if (!finishPositionSample) return
      const delay = Math.round(performance.now() - rectFetchStartTime)
      for (const entry of entries) {
        if (entry.time > (sizeReadAt.get(entry.target) ?? -Infinity)) {
          BoundingRects.set(entry.target, entry.boundingClientRect)
        }
      }
      if (
        process.env.NODE_ENV === 'development' &&
        view.location?.search?.includes('__tamaDebugLayout') &&
        delay > 50
      ) {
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
  let frameId: number | undefined
  let waitTimer: ReturnType<typeof setTimeout> | undefined
  // the next measurement skips the wait: the first one, and one asked for by
  // measureOnNextFrame, even while another is in flight
  let measureSoon = true

  // wait out the skipped frames on a timer, then measure in one animation frame. a frame
  // callback on every frame keeps the browser producing main frames (style, paint, and a
  // restyle of every running css animation) even when nothing on the page changes
  function scheduleLayoutFrame() {
    if (
      !positionObserver ||
      waitTimer !== undefined ||
      frameId !== undefined ||
      finishPositionSample ||
      !observedNodes.size ||
      doc.hidden
    )
      return
    waitTimer = setTimeout(
      () => {
        waitTimer = undefined
        if (view.requestAnimationFrame)
          frameId = view.requestAnimationFrame(layoutOnAnimationFrame)
        else layoutOnAnimationFrame()
      },
      measureSoon ? 0 : skipFrames * FRAME_MS
    )
    measureSoon = false
  }

  function layoutOnAnimationFrame() {
    frameId = undefined
    const targets = new Set<HTMLElement>()

    for (const [node, owners] of observedNodes) {
      const parentElement = node.parentElement
      if (!(parentElement instanceof view.HTMLElement)) {
        for (const owner of owners) releaseLayoutNode(node, owner)
        continue
      }
      if (!hasActiveSubscription(owners)) continue
      targets.add(node)
      targets.add(parentElement)
    }

    if (targets.size) {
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
        for (const node of targets)
          if (observedNodes.has(node)) updateLayoutIfChanged(node)
        scheduleLayoutFrame()
      }
    }
  }

  function stopLayoutFrame() {
    clearTimeout(waitTimer)
    waitTimer = undefined
    if (frameId !== undefined) view.cancelAnimationFrame(frameId)
    frameId = undefined
    finishPositionSample?.()
    measureSoon = true
  }

  function onVisibilityChange() {
    if (doc.hidden) stopLayoutFrame()
    else scheduleLayoutFrame()
  }

  function measureOnNextFrame() {
    if (waitTimer !== undefined) stopLayoutFrame()
    measureSoon = true
    scheduleLayoutFrame()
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
      owner.onLayout(event)
    })
  }

  function observe(node: HTMLElement, owner: LayoutSubscription, initial: boolean) {
    const firstNode = !observedNodes.size
    let owners = observedNodes.get(node)
    if (!owners) {
      observedNodes.set(node, (owners = new Set()))
      sizeObserver?.observe(node, { box: 'border-box' })
    }
    owners.add(owner)
    if (firstNode) doc.addEventListener('visibilitychange', onVisibilityChange)
    scheduleLayoutFrame()
    if (initial) measure(node, owner)
    return () => releaseLayoutNode(node, owner)
  }

  function releaseLayoutNode(node: HTMLElement, owner: LayoutSubscription) {
    const owners = observedNodes.get(node)
    if (!owners?.delete(owner)) return
    if (!owners.size) {
      observedNodes.delete(node)
      sizeObserver?.unobserve(node)
      // A pending position sample also observes parents. Release its whole batch.
      if (!observedNodes.size) {
        doc.removeEventListener('visibilitychange', onVisibilityChange)
        stopLayoutFrame()
        positionObserver?.disconnect?.()
        sizeObserver?.disconnect()
        for (const resume of disabledScopes.values()) resume.delete(measureOnNextFrame)
        sessions.delete(doc)
      } else if (finishPositionSample) {
        stopLayoutFrame()
        scheduleLayoutFrame()
      }
    }
  }

  return { observe, measureOnNextFrame }
}

function observeLayoutNode(
  node: HTMLElement,
  owner: LayoutSubscription,
  initial = false
) {
  const doc = node.ownerDocument
  if (!doc.defaultView) return () => {}
  let session = sessions.get(doc)
  if (!session) sessions.set(doc, (session = createLayoutSession(doc)))
  return session.observe(node, owner, initial)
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
    const view = node?.ownerDocument?.defaultView
    if (!onLayout || !view || !(node instanceof view.HTMLElement)) return
    const owner = { onLayout, disableKey }
    active.current = owner
    const release = observeLayoutNode(node, owner, true)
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
    const Observer = node?.ownerDocument?.defaultView?.IntersectionObserver
    if (node?.nodeType !== 1 || !Observer) {
      res(false)
      return
    }
    const io = new Observer((entries) => {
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
  const view = relativeNode?.ownerDocument.defaultView
  if (view && relativeNode instanceof view.HTMLElement) {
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
