import { useEffect, useRef, type RefObject } from 'react'

type ScrollLock = {
  ranges: Set<Range>
  release(): void
}

const lockKey = Symbol.for('thestralui.remove-scroll')
type LockDocument = Document & { [lockKey]?: ScrollLock }

// Track content near the top of the viewport so a change in line wrapping or
// responsive layout while the body is fixed doesn't lose the reading position.
function visibleAnchor(doc: Document, view: Window) {
  if (!doc.elementsFromPoint) return
  const x = view.innerWidth / 2
  for (let y = 0; y < view.innerHeight; y += 40) {
    for (const element of doc.elementsFromPoint(x, y)) {
      if (element === doc.body || element === doc.documentElement) continue
      const top = element.getBoundingClientRect().top
      if (top < 0) continue
      let parent: Element | null = element
      while (parent && parent !== doc.body) {
        const position = view.getComputedStyle(parent).position
        if (position === 'fixed' || position === 'sticky') break
        parent = parent.parentElement
      }
      if (parent === doc.body) return { element, top }
    }
  }
}

// Some engines stop resolving sticky insets against the viewport when
// the body becomes fixed. Compensate only if the pinned header actually moved.
function pinnedHeader(doc: Document, view: Window) {
  const edge = doc.elementsFromPoint?.(view.innerWidth / 2, 0) ?? []
  const header = edge.find(
    (node): node is HTMLElement =>
      'style' in node && view.getComputedStyle(node).position === 'sticky'
  )
  if (!header) return
  const top = header.getBoundingClientRect().top
  return () => {
    const offset = top - header.getBoundingClientRect().top
    if (!offset) return
    const inline = header.style.transform
    const current = view.getComputedStyle(header).transform
    header.style.transform = `translateY(${offset}px) ${current === 'none' ? '' : current}`
    const applied = header.style.transform
    return () => {
      if (header.style.transform === applied) header.style.transform = inline
    }
  }
}

function lock(doc: Document, view: Window): ScrollLock {
  const { documentElement: html, body } = doc
  const { navigator, scrollX, scrollY, innerWidth } = view
  // The same fixed-body workaround is needed in Safari and embedded WKWebViews.
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const anchor = isIOS && scrollY > 0 ? visibleAnchor(doc, view) : undefined
  const correctHeader = isIOS && scrollY > 0 ? pinnedHeader(doc, view) : undefined
  const previousFocus = doc.activeElement
  const htmlStyles = {
    overflow: html.style.overflow,
    scrollbarGutter: html.style.scrollbarGutter,
    overscrollBehavior: html.style.overscrollBehavior,
  }
  const bodyStyles = {
    overscrollBehavior: body.style.overscrollBehavior,
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    overflow: body.style.overflow,
  }

  // iOS overlay scrollbars need no reserved gutter or clientWidth layout read.
  if (!isIOS && innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
  html.style.overflow = 'hidden'
  html.style.overscrollBehavior = 'none'
  body.style.overscrollBehavior = 'none'
  if (isIOS) {
    body.style.position = 'fixed'
    body.style.top = -scrollY + 'px'
    // Opposing insets preserve the original content box, including margins.
    body.style.left = -scrollX + 'px'
    body.style.right = scrollX + 'px'
    // A hidden overflow would create a new scrollport for sticky descendants.
    body.style.overflow = 'clip'
  }

  const restoreHeader = correctHeader?.()
  const ranges = new Set<Range>()
  function preventBackgroundScroll(event: WheelEvent | TouchEvent) {
    if (event.ctrlKey || ('touches' in event && event.touches.length > 1)) return
    const target = event.target as Node | null
    if (!target?.nodeType) return
    for (const range of ranges) {
      if (range.intersectsNode(target)) return
    }
    event.preventDefault()
  }
  const options = { passive: false, capture: true }
  doc.addEventListener('touchmove', preventBackgroundScroll, options)
  doc.addEventListener('wheel', preventBackgroundScroll, options)
  return {
    ranges,
    release() {
      doc.removeEventListener('touchmove', preventBackgroundScroll, true)
      doc.removeEventListener('wheel', preventBackgroundScroll, true)
      restoreHeader?.()
      Object.assign(html.style, htmlStyles)
      if (isIOS) Object.assign(body.style, bodyStyles)
      else body.style.overscrollBehavior = bodyStyles.overscrollBehavior

      const behavior = html.style.scrollBehavior
      html.style.scrollBehavior = 'auto'
      const y =
        anchor?.element.isConnected && innerWidth !== view.innerWidth
          ? view.scrollY + anchor.element.getBoundingClientRect().top - anchor.top
          : scrollY
      if (isIOS || scrollX !== view.scrollX || y !== view.scrollY) {
        view.scrollTo(scrollX, y)
      }
      // A focus transfer can intentionally move the page during the lock.
      // Reveal that control after restoring the original viewport.
      const focus = doc.activeElement
      if (focus && focus !== previousFocus && focus !== body && focus !== html) {
        focus.scrollIntoView?.({
          block: 'nearest',
          inline: 'nearest',
          behavior: 'instant',
        })
      }
      html.style.scrollBehavior = behavior
    },
  }
}

export function useDisableBodyScroll(enabled: boolean): {
  start: RefObject<HTMLTemplateElement | null>
  end: RefObject<HTMLTemplateElement | null>
} {
  const start = useRef<HTMLTemplateElement>(null)
  const end = useRef<HTMLTemplateElement>(null)
  useEffect(() => {
    if (!enabled || !start.current || !end.current) return
    const doc: LockDocument = start.current.ownerDocument
    if (!doc.defaultView) return
    // A document can host several independent React roots and package copies.
    const state = (doc[lockKey] ??= lock(doc, doc.defaultView))
    const range = doc.createRange()
    range.setStartAfter(start.current)
    range.setEndBefore(end.current)
    state.ranges.add(range)
    return () => {
      state.ranges.delete(range)
      if (state.ranges.size) return
      delete doc[lockKey]
      state.release()
    }
  }, [enabled])
  return { start, end }
}
