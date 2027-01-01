import type { DragAxis, DragOwner, DragPoint } from '@thestralui/contracts/input/drag'
import { useMemo, useState, type ReactElement } from 'react'
import { useGet } from '../../runtime/event'
import { useIsomorphicLayoutEffect } from '../../runtime/environment'
import { dragPort } from '../../runtime/ports/drag-session'

type Options = {
  axis: DragAxis
  disabled?: boolean
  touchOnly?: boolean
  /** A different owner invalidates every outstanding sample. */
  owner?: unknown
  onStart?(point: DragPoint): void
  onMove?(point: DragPoint): void
  onEnd(point: DragPoint): void
  onTap?(point: DragPoint): void
  onCancel?(): void
}

const idle = { handlers: {}, wrap: (child: ReactElement) => child, release() {} }

/** Reject delayed events from an earlier configuration, including after A → B → A. */
export function useDragRevision(...inputs: unknown[]) {
  const [previous, save] = useState({ inputs, revision: 1 })
  if (
    inputs.length === previous.inputs.length &&
    inputs.every((input, i) => Object.is(input, previous.inputs[i]))
  )
    return previous.revision
  const revision = previous.revision + 1
  save({ inputs, revision })
  return revision
}

function session(axis: DragAxis, read: () => Options, owner: unknown): DragOwner {
  let start: DragPoint | undefined
  let claimed = false
  function cancel() {
    start = undefined
    if (!claimed) return
    claimed = false
    read().onCancel?.()
  }
  function move(point: DragPoint) {
    if (!start) return false
    if (!claimed) {
      const main = Math.abs(axis === 'x' ? point.dx : point.dy)
      const cross = Math.abs(axis === 'x' ? point.dy : point.dx)
      if (cross >= 8 && cross >= main * 1.5) start = undefined
      if (!start || main < 8 || main < cross * 1.5) return false
      claimed = true
      read().onStart?.(start)
    }
    read().onMove?.(point)
    return true
  }
  return {
    begin(point) {
      if (!Object.is(owner, read().owner)) return
      cancel()
      start = point
      if (axis === 'ink') {
        claimed = true
        read().onStart?.(point)
      }
    },
    move,
    end(point) {
      if (!start) return false
      const moved = claimed || move(point)
      const tap = start && Math.max(Math.abs(point.dx), Math.abs(point.dy)) < 8
      start = undefined
      claimed = false
      if (moved) read().onEnd(point)
      else if (tap) read().onTap?.(point)
      return moved
    },
    cancel,
  }
}

export function useDragSession(options: Options) {
  const { axis, disabled, touchOnly, owner } = options
  const read = useGet(options)
  const binding = useMemo(() => {
    if (disabled) return idle
    const drag = session(axis, read, owner)
    const host = dragPort(axis, drag, !!touchOnly)
    return {
      ...host,
      release() {
        host.release()
        drag.cancel()
      },
    }
  }, [axis, disabled, touchOnly, owner, read])
  useIsomorphicLayoutEffect(() => binding.release, [binding])
  return binding
}
