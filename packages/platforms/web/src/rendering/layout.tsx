import type {
  LayoutEvent,
  LayoutObserver,
  LayoutValue,
  MeasureInWindowCb,
  MeasureCb,
  WindowLayout,
} from '../../../../contracts/src/rendering/layout'

// Observer entries can include other elements. Only an HTML host or its
// parent supplies offsetWidth, offsetHeight and a box to measure.
type ObservedNode = IntersectionObserverEntry['target']
type LayoutNode = NonNullable<ObservedNode['parentElement']>
type LayoutDocument = LayoutNode['ownerDocument']
type LayoutSubscription = Parameters<LayoutObserver['observeLayout']>[1] & {
  previous?: {
    rect: DOMRectReadOnly
    parentRect: DOMRectReadOnly
    layout: LayoutValue
  }
}

interface BrowserLayout extends LayoutObserver {
  enable(page: LayoutDocument | undefined): void
  getElementLayoutEvent(
    nodeRect: DOMRectReadOnly,
    parentRect: DOMRectReadOnly,
    node?: LayoutNode
  ): LayoutEvent
  registerLayoutNode(
    node: LayoutNode,
    onChange: () => void,
    disableKey?: string
  ): () => void
  getBoundingClientRectAsync(node: LayoutNode | null): Promise<DOMRectReadOnly | false>
  measureNode(
    node: LayoutNode,
    relativeTo?: LayoutNode | null
  ): Promise<LayoutValue | null>
  measure(node: LayoutNode, callback: MeasureCb): Promise<LayoutValue | null>
  createMeasure(node: LayoutNode): (callback: MeasureCb) => Promise<LayoutValue | null>
  measureInWindow(
    node: LayoutNode,
    callback: MeasureInWindowCb
  ): Promise<WindowLayout | null>
  createMeasureInWindow(
    node: LayoutNode
  ): (callback: MeasureInWindowCb) => Promise<WindowLayout | null>
  measureLayout(
    node: LayoutNode,
    relativeNode: LayoutNode,
    callback: MeasureCb
  ): Promise<LayoutValue | null>
  createMeasureLayout(
    node: LayoutNode
  ): (relativeTo: LayoutNode, callback: MeasureCb) => Promise<LayoutValue | null>
}

export function createBrowserLayout(
  pretransformDimensionsEnabled: () => boolean
): BrowserLayout {
  const sessions = new WeakMap<LayoutDocument, ReturnType<typeof createLayoutSession>>()
  // A disabled scope may contain portals. Wake only the documents whose
  // measurement loop paused for that scope.
  const disabledScopes = new Map<string, Set<() => void>>()

  function suspendLayout(id: string) {
    const resume = new Set<() => void>()
    disabledScopes.set(id, resume)
    return () => {
      disabledScopes.delete(id)
      resume.forEach((measure) => measure())
    }
  }

  function observeLayout(target: unknown, owner: LayoutSubscription) {
    const node = target as LayoutNode | undefined
    const view = node?.ownerDocument?.defaultView
    if (!view || !(node instanceof view.HTMLElement)) return
    return observeLayoutNode(node, owner, true)
  }

  function enable(page: LayoutDocument | undefined) {
    if (page) sessions.get(page)?.measureOnNextFrame()
  }

  function rectsEqual(a: DOMRectReadOnly, b: DOMRectReadOnly): boolean {
    return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  }

  function createLayoutSession(doc: LayoutDocument) {
    const view = doc.defaultView!
    const observedNodes = new Map<LayoutNode, Set<LayoutSubscription>>()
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

    const BoundingRects = new WeakMap<ObservedNode, DOMRectReadOnly>()
    // A pending position sample can be older than a size already delivered to a host.
    const sizeReadAt = new WeakMap<ObservedNode, number>()
    function measure(node: LayoutNode, initial?: LayoutSubscription) {
      const parent = node.parentElement
      if (!parent) return
      const time = performance.now()
      function read(target: LayoutNode) {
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
          const node = target as LayoutNode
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
        finishPositionSample(delay)
      })

    function updateLayoutIfChanged(node: LayoutNode) {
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
      const targets = new Set<LayoutNode>()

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
      node: LayoutNode,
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

    function observe(node: LayoutNode, owner: LayoutSubscription, initial: boolean) {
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

    function releaseLayoutNode(node: LayoutNode, owner: LayoutSubscription) {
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
    node: LayoutNode,
    owner: LayoutSubscription,
    initial = false
  ) {
    const doc = node.ownerDocument
    if (!doc.defaultView) return () => {}
    let session = sessions.get(doc)
    if (!session) sessions.set(doc, (session = createLayoutSession(doc)))
    return session.observe(node, owner, initial)
  }

  const getElementLayoutEvent = (
    nodeRect: DOMRectReadOnly,
    parentRect: DOMRectReadOnly,
    node?: LayoutNode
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
    aNode?: LayoutNode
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

  function registerLayoutNode(
    node: LayoutNode,
    onChange: () => void,
    disableKey = ''
  ): () => void {
    return observeLayoutNode(node, { onLayout: onChange, disableKey })
  }

  const getBoundingClientRectAsync = (
    node: LayoutNode | null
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

  const measureNode = async (
    node: LayoutNode,
    relativeTo?: LayoutNode | null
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

  async function measureWithCallback(
    node: LayoutNode,
    callback: MeasureCb,
    relativeNode?: LayoutNode
  ) {
    const out = await measureNode(node, relativeNode)
    if (out) callback?.(out.x, out.y, out.width, out.height, out.pageX, out.pageY)
    return out
  }

  const measure = measureWithCallback

  const createMeasure = (node: LayoutNode) => (callback: MeasureCb) =>
    measure(node, callback)

  const measureInWindow = (node: LayoutNode, callback: MeasureInWindowCb) =>
    measure(node, (_x, _y, width, height, pageX, pageY) =>
      callback?.(pageX, pageY, width, height)
    )

  const createMeasureInWindow = (node: LayoutNode) => (callback: MeasureInWindowCb) =>
    measureInWindow(node, callback)

  const measureLayout = (
    node: LayoutNode,
    relativeNode: LayoutNode,
    callback: MeasureCb
  ) => measureWithCallback(node, callback, relativeNode)

  const createMeasureLayout =
    (node: LayoutNode) => (relativeTo: LayoutNode, callback: MeasureCb) =>
      measureLayout(node, relativeTo, callback)

  return {
    suspendLayout,
    observeLayout,
    enable,
    getElementLayoutEvent,
    registerLayoutNode,
    getBoundingClientRectAsync,
    measureNode,
    measure,
    createMeasure,
    measureInWindow,
    createMeasureInWindow,
    measureLayout,
    createMeasureLayout,
  }
}
