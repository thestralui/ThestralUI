import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, vi } from 'vitest'

export function mounted<T extends Node>(node: T | null): T {
  if (!node) throw new Error('Expected a mounted DOM node')
  return node
}

// Run each gesture against both the Pointer Events and fallback listeners.
export function describeWithPointerEvent(
  name: string,
  suite: (enabled: boolean) => void
) {
  describe.each([true, false])(`${name} (PointerEvent: %s)`, (enabled) => {
    beforeEach(() => {
      if (!enabled) vi.stubGlobal('PointerEvent', undefined)
    })
    afterEach(() => vi.unstubAllGlobals())
    suite(enabled)
  })
}

type Pointer = 'touch' | 'mouse' | 'pen'
type PointerOptions = { pointerType?: Pointer; relatedTarget?: Node | null }

export function createEventTarget(target: Node | null) {
  const node = mounted(target)
  function dispatch(
    type: string,
    { pointerType = 'mouse', relatedTarget }: PointerOptions = {},
    x = 0,
    y = 0
  ) {
    const bubbles = type !== 'enter' && type !== 'leave'
    const init = { bubbles, pointerType, relatedTarget, clientX: x, clientY: y }
    if (typeof window.PointerEvent === 'function') {
      node.dispatchEvent(new PointerEvent('pointer' + type, init))
    } else if (pointerType === 'touch') {
      const touch = type === 'down' ? 'start' : type === 'up' ? 'end' : type
      node.dispatchEvent(new TouchEvent('touch' + touch, init))
      // Browsers also send compatibility mouse events after a tap.
      if (type === 'up') {
        node.dispatchEvent(new MouseEvent('mousedown', init))
        node.dispatchEvent(new MouseEvent('mouseup', init))
      }
    } else {
      node.dispatchEvent(new MouseEvent('mouse' + type, init))
    }
  }
  return {
    node,
    click: () => fireEvent.click(node),
    keydown: () => fireEvent.keyDown(node),
    pointerdown: (options: PointerOptions) => dispatch('down', options),
    pointerup: (options: PointerOptions) => dispatch('up', options),
    pointermove: (options: PointerOptions) => dispatch('move', options),
    pointerhover: ({ x, y }: { x: number; y: number }) => dispatch('move', {}, x, y),
    pointerover(options?: PointerOptions) {
      dispatch('move', options)
      dispatch('over', options)
      if (!node.contains(options?.relatedTarget ?? null)) dispatch('enter', options)
    },
    pointerout(options?: PointerOptions) {
      dispatch('out', options)
      if (!node.contains(options?.relatedTarget ?? null)) dispatch('leave', options)
    },
  }
}
