import type { ConnectSnap } from '@thestralui/contracts/rendering/snap'

export const connectSnap: ConnectSnap = (target, move, settle, axis) => {
  // WebScrollView exposes its scroll element directly, with native scroll methods.
  const node = target as unknown as HTMLElement
  const owner = node.ownerDocument
  const scrollEnd = 'onscrollend' in node
  let timer: ReturnType<typeof setTimeout> | undefined
  let held = false
  let pending = false
  let endedWhileHeld = false
  const sign = axis?.direction === 'rtl' ? -1 : 1
  const read = () => (axis?.horizontal ? sign * node.scrollLeft : node.scrollTop)
  let last = read()
  function finish() {
    if (!pending) return
    if (held) {
      endedWhileHeld = true
      return
    }
    endedWhileHeld = false
    pending = false
    settle(last)
  }
  function defer() {
    clearTimeout(timer)
    if (!held && !scrollEnd && pending) timer = setTimeout(finish, 100)
  }
  function scroll() {
    const offset = read()
    if (last === offset) return
    last = offset
    pending = true
    endedWhileHeld = false
    move(last)
    defer()
  }
  function hold() {
    held = true
    clearTimeout(timer)
  }
  function release() {
    if (!held) return
    held = false
    if (endedWhileHeld) finish()
    else defer()
  }
  node.addEventListener('scroll', scroll, { passive: true })
  node.addEventListener('scrollend', finish)
  node.addEventListener('pointerdown', hold)
  owner.addEventListener('pointerup', release, true)
  owner.addEventListener('pointercancel', release, true)
  return {
    moveTo(offset) {
      pending = false
      endedWhileHeld = false
      clearTimeout(timer)
      if (axis?.horizontal) node.scrollLeft = sign * offset
      else node.scrollTop = offset
      // Read back the actual clamped and pixel-rounded browser position.
      last = read()
    },
    dispose() {
      clearTimeout(timer)
      node.removeEventListener('scroll', scroll)
      node.removeEventListener('scrollend', finish)
      node.removeEventListener('pointerdown', hold)
      owner.removeEventListener('pointerup', release, true)
      owner.removeEventListener('pointercancel', release, true)
    },
  }
}
