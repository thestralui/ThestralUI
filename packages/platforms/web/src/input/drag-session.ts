import type { DragPoint, DragPort } from '@thestralui/contracts/input/drag'
import type { PointerEvent as ReactPointer } from 'react'
import { captureDrag, pointerBounds } from './drag'

// Only the innermost drag handle owns a press, even inside a draggable drawer.
const handled = new WeakSet<PointerEvent>()

export const dragSession: DragPort = (axis, owner, touchOnly) => {
  let release = () => {}
  function begin({ nativeEvent: down, currentTarget: node }: ReactPointer<HTMLElement>) {
    if (
      handled.has(down) ||
      down.button !== 0 ||
      down.isPrimary === false ||
      (touchOnly && down.pointerType === 'mouse')
    )
      return
    handled.add(down)
    release()
    const doc = node.ownerDocument
    const window = doc.defaultView!
    const rect = pointerBounds(node)
    // Pointer coordinates are visual pixels. Ink points use the layout size
    // of the signing surface even inside a zoomed or transformed container.
    const scaleX =
      axis === 'ink' && rect.width && node.offsetWidth ? node.offsetWidth / rect.width : 1
    const scaleY =
      axis === 'ink' && rect.height && node.offsetHeight
        ? node.offsetHeight / rect.height
        : 1
    const id = down.pointerId
    let captured = false
    let last = down
    let vx = 0
    let vy = 0

    function point(sample: PointerEvent): DragPoint {
      const dt = sample.timeStamp - last.timeStamp
      if (
        dt > 0 &&
        (dt > 80 || sample.clientX !== last.clientX || sample.clientY !== last.clientY)
      ) {
        vx = ((sample.clientX - last.clientX) * 1000) / dt
        vy = ((sample.clientY - last.clientY) * 1000) / dt
        last = sample
      }
      return {
        x: (sample.clientX - rect.left) * scaleX,
        y: (sample.clientY - rect.top) * scaleY,
        dx: sample.clientX - down.clientX,
        dy: sample.clientY - down.clientY,
        vx,
        vy,
      }
    }
    function capture() {
      if (captured || !node.setPointerCapture) return
      try {
        captured = captureDrag(node, id, true)
      } catch {
        // A pointer can disappear before the browser delivers its queued move.
        cancel()
      }
    }
    function move(event: PointerEvent) {
      if (event.pointerId !== id) return
      const samples = axis === 'ink' ? event.getCoalescedEvents?.() : undefined
      for (const sample of samples?.length ? samples : [event]) {
        if (owner.move(point(sample))) capture()
      }
    }
    function finish(event: PointerEvent) {
      if (event.pointerId !== id) return
      const dragged = owner.end(point(event))
      release()
      if (dragged) {
        // The compatibility click belongs to this release only.
        const block = (click: MouseEvent) => {
          if (!click.detail) return
          click.preventDefault()
          click.stopImmediatePropagation()
        }
        doc.addEventListener('click', block, true)
        window.setTimeout(() => doc.removeEventListener('click', block, true), 0)
      }
    }
    function lost(event: PointerEvent) {
      if (event.pointerId === id) cancel()
    }
    function another(event: PointerEvent) {
      if (event.pointerId !== id && axis !== 'ink') cancel()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        cancel()
      }
    }
    function cancel() {
      release()
      owner.cancel()
    }
    release = () => {
      release = () => {}
      doc.removeEventListener('pointerdown', another, true)
      doc.removeEventListener('pointermove', move, true)
      doc.removeEventListener('pointerup', finish, true)
      doc.removeEventListener('pointercancel', lost, true)
      doc.removeEventListener('keydown', escape, true)
      window.removeEventListener('blur', cancel)
      node.removeEventListener('lostpointercapture', lost)
      if (captured && node.hasPointerCapture(id)) node.releasePointerCapture(id)
    }
    doc.addEventListener('pointerdown', another, true)
    doc.addEventListener('pointermove', move, true)
    doc.addEventListener('pointerup', finish, true)
    doc.addEventListener('pointercancel', lost, true)
    doc.addEventListener('keydown', escape, true)
    window.addEventListener('blur', cancel)
    node.addEventListener('lostpointercapture', lost)
    owner.begin(point(down))
    if (axis === 'ink') capture()
  }
  return {
    handlers: {
      onPointerDown: begin,
      touchAction: axis === 'ink' ? 'none' : axis === 'x' ? 'pan-y' : 'pan-x',
    },
    wrap: (child) => child,
    release: () => release(),
  }
}
