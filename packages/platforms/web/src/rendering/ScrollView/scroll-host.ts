import * as React from 'react'

type ScrollNode = React.ComponentRef<'div'>

function logicalX(node: ScrollNode, offset: number) {
  if (!offset) return 0
  return node.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl'
    ? -offset
    : offset
}

function normalizeScrollEvent(e: React.UIEvent<ScrollNode>) {
  const target = e.currentTarget
  return {
    nativeEvent: {
      contentOffset: {
        x: logicalX(target, target.scrollLeft),
        y: target.scrollTop,
      },
      contentSize: { width: target.scrollWidth, height: target.scrollHeight },
      layoutMeasurement: { width: target.clientWidth, height: target.clientHeight },
    },
    timeStamp: e.timeStamp,
    // The values are copied during dispatch and are already safe to retain.
    persist() {},
  }
}

// The compatibility entry exposes live measurements, while styled hosts
// capture logical offsets during dispatch so the payload can be retained.
export function compatScrollEvent(e: React.UIEvent<ScrollNode>) {
  const target = e.currentTarget
  return {
    nativeEvent: {
      contentOffset: {
        get x() {
          return target.scrollLeft
        },
        get y() {
          return target.scrollTop
        },
      },
      contentSize: {
        get height() {
          return target.scrollHeight
        },
        get width() {
          return target.scrollWidth
        },
      },
      layoutMeasurement: {
        get height() {
          return target.offsetHeight
        },
        get width() {
          return target.offsetWidth
        },
      },
    },
    timeStamp: Date.now(),
  }
}

function setScrollRef(ref: React.ForwardedRef<ScrollNode>, node: ScrollNode | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

export function useScrollHost(
  forwardedRef: React.ForwardedRef<any>,
  horizontal: boolean | undefined,
  scrollEventThrottle: number,
  emitScroll:
    | ((
        event:
          | ReturnType<typeof normalizeScrollEvent>
          | ReturnType<typeof compatScrollEvent>
      ) => void)
    | undefined,
  compat?: typeof compatScrollEvent
) {
  const scrollNodeRef = React.useRef<any>(null)
  const innerViewRef = React.useRef<any>(null)
  const scrollRef = React.useRef<{
    timer?: ReturnType<typeof setTimeout>
    lastTick: number
  }>({
    lastTick: 0,
  })
  const tracksScroll = !!emitScroll
  React.useEffect(() => {
    const scroll = scrollRef.current
    return () => {
      clearTimeout(scroll.timer)
      scroll.timer = undefined
    }
  }, [tracksScroll])

  const scrollTo = React.useCallback(
    (
      options?:
        | number
        | (ScrollToOptions & { x?: number; y?: number; animated?: boolean }),
      top?: number
    ) => {
      const node = scrollNodeRef.current
      if (node == null) return
      // The ref is also a DOM element. Preserve both standard overloads and
      // their physical coordinates when augmenting it with native methods.
      if (typeof options === 'number') return node.scroll(options, top)
      if (options && ('top' in options || 'left' in options || 'behavior' in options)) {
        return node.scroll(options)
      }
      const { x: offset = 0, y = 0, animated = true } = options || {}
      const x = compat ? offset : logicalX(node, offset)
      if (typeof node.scroll === 'function') {
        const reduceMotion =
          !compat &&
          node.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')
            .matches
        node.scroll({
          top: y,
          left: x,
          behavior: reduceMotion ? 'instant' : animated ? 'smooth' : 'auto',
        })
      } else {
        node.scrollLeft = x
        node.scrollTop = y
      }
    },
    [compat]
  )

  const scrollToEnd = React.useCallback(
    (options?: { animated?: boolean }) => {
      const node = scrollNodeRef.current
      if (node == null) return
      const animated = (options && options.animated) !== false
      const x = horizontal ? node.scrollWidth : 0
      const y = horizontal ? 0 : node.scrollHeight
      scrollTo({ x, y, animated })
    },
    [horizontal, scrollTo]
  )

  const setScrollNodeRef = React.useCallback(
    (node: any) => {
      scrollNodeRef.current = node
      if (node != null) {
        node.getScrollResponder = () => node
        node.getScrollableNode = () => node
        node.getInnerViewNode = () => innerViewRef.current
        node.getInnerViewRef = () => innerViewRef.current
        node.getNativeScrollRef = () => node
        node.scrollTo = scrollTo
        node.scrollToEnd = scrollToEnd
        node.flashScrollIndicators = () => {}
      }
      setScrollRef(forwardedRef, node)
    },
    [forwardedRef, scrollTo, scrollToEnd]
  )

  function handleScroll(e: React.UIEvent<ScrollNode>) {
    e.stopPropagation()
    if (!tracksScroll || e.target !== scrollNodeRef.current) return
    const scroll = scrollRef.current
    const event = compat ? compat(e) : normalizeScrollEvent(e)
    const first = scroll.timer === undefined
    clearTimeout(scroll.timer)
    scroll.timer = setTimeout(() => {
      scroll.timer = undefined
      emitScroll?.(event)
    }, 100)
    const now = Date.now()
    if (
      first ||
      (scrollEventThrottle > 0 && now - scroll.lastTick >= scrollEventThrottle)
    ) {
      scroll.lastTick = now
      emitScroll?.(event)
    }
  }

  return { scrollNodeRef, innerViewRef, setScrollNodeRef, handleScroll }
}

export function observeScrollPages(
  node: React.ComponentRef<'span'>,
  content: React.ComponentRef<'span'>,
  trackFocus: boolean,
  horizontal: boolean | undefined,
  pagingEnabled: boolean | undefined,
  setPageCount: (pages: number) => void
) {
  const measure = () => {
    const viewport = horizontal ? node.clientWidth : node.clientHeight
    if (!viewport) return
    // The old snap anchors can extend beyond the new content after a list
    // shrinks. Measuring the scrollport would count those obsolete pages.
    const extent = pagingEnabled
      ? pageExtent(node, content, horizontal)
      : horizontal
        ? node.scrollWidth
        : node.scrollHeight
    if (trackFocus) node.tabIndex = extent > viewport ? 0 : -1
    if (pagingEnabled) setPageCount(Math.ceil(extent / viewport))
  }
  measure()
  const Observer = node.ownerDocument.defaultView?.ResizeObserver
  if (!Observer) return
  const observer = new Observer(measure)
  observer.observe(node)
  observer.observe(content)
  return () => observer.disconnect()
}

function pageExtent(
  node: React.ComponentRef<'span'>,
  content: React.ComponentRef<'span'>,
  horizontal?: boolean
) {
  const view = node.ownerDocument.defaultView!
  const portStyle = view.getComputedStyle(node)
  const contentStyle = view.getComputedStyle(content)
  if (horizontal) {
    const start =
      portStyle.direction === 'rtl'
        ? node.clientWidth - content.offsetLeft - content.offsetWidth
        : content.offsetLeft
    return (
      start +
      Math.max(content.offsetWidth, content.scrollWidth) +
      parseFloat(contentStyle.marginInlineEnd) +
      parseFloat(portStyle.paddingInlineEnd)
    )
  }
  return (
    content.offsetTop +
    Math.max(content.offsetHeight, content.scrollHeight) +
    parseFloat(contentStyle.marginBottom) +
    parseFloat(portStyle.paddingBottom)
  )
}
