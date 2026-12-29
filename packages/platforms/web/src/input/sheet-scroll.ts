type ScrollHost = NonNullable<ParentNode['parentElement']>

export function sheetScroll(node: ScrollHost) {
  node.style.overscrollBehavior = 'contain'
  let overflow = ''
  const enableScroll = () => {
    node.style.overflowY = overflow
  }
  return {
    enableScroll,
    disableScroll() {
      if (node.style.overflowY !== 'hidden') {
        overflow = node.style.overflowY
        node.style.overflowY = 'hidden'
      }
    },
    get offset() {
      return node.scrollTop
    },
    get maximum() {
      return node.scrollHeight - node.clientHeight
    },
    update(offset: number) {
      if (node.scrollTop === offset) return false
      node.scrollTop = offset
      return true
    },
    observe(
      start: (event: TouchEvent) => void,
      move: (event: TouchEvent) => void,
      end: () => void
    ) {
      const controller = new node.ownerDocument.defaultView!.AbortController()
      const passive = { signal: controller.signal, passive: true }
      node.addEventListener('touchstart', start, passive)
      node.addEventListener('touchmove', move, {
        signal: controller.signal,
        passive: false,
      })
      node.addEventListener('touchend', end, passive)
      node.addEventListener('touchcancel', end, passive)
      return () => {
        enableScroll()
        controller.abort()
      }
    },
  }
}
