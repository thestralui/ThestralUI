import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { UIManager } from '..'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

// jsdom does not compute layout. Give each element its untransformed offsets.
function element(left: number, top: number, parent = document.body) {
  const node = document.createElement('div')
  parent.append(node)
  Object.defineProperties(node, {
    offsetLeft: { value: left },
    offsetTop: { value: top },
    offsetParent: { value: parent },
    offsetWidth: { value: 80 },
    offsetHeight: { value: 25 },
  })
  return node
}

test('measureLayout reports relative and viewport coordinates on the success callback', async () => {
  vi.stubGlobal('scrollX', 4)
  vi.stubGlobal('scrollY', 6)
  const relative = element(11, 17)
  const parent = element(30, 40)
  Object.defineProperties(parent, { clientLeft: { value: 2 }, clientTop: { value: 3 } })
  parent.scrollLeft = 5
  parent.scrollTop = 7
  const node = element(10, 20, parent)
  const failure = vi.fn()
  const success = vi.fn()

  const result = UIManager.measureLayout(node, relative, failure, success)
  await result
  expect(result).toBeUndefined()
  expect(success).not.toHaveBeenCalled()
  vi.runAllTimers()
  expect(success).toHaveBeenCalledExactlyOnceWith(26, 39, 80, 25, 33, 50)
  expect(failure).not.toHaveBeenCalled()
})

test('measureLayout defaults to the parent when no relative node is supplied', async () => {
  const node = element(3, 7, element(14, 22))
  const success = vi.fn()
  await UIManager.measureLayout(node, undefined, vi.fn(), success)
  vi.runAllTimers()
  expect(success).toHaveBeenCalledExactlyOnceWith(3, 7, 80, 25, 17, 29)
})

test('measureLayout skips callbacks if the reference is detached before measurement', async () => {
  const relative = element(5, 10)
  const failure = vi.fn()
  const success = vi.fn()
  await UIManager.measureLayout(element(15, 20), relative, failure, success)
  relative.remove()
  vi.runAllTimers()
  expect(success).not.toHaveBeenCalled()
  expect(failure).not.toHaveBeenCalled()
})
