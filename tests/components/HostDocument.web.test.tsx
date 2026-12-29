import {
  Dimensions,
  getResponderPaths,
  hasValidSelection,
  isSelectionValid,
  setResponderId,
  usePressEvents,
  useResponderEvents,
} from '@thestralui/react-native-web'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { afterEach, expect, test, vi } from 'vitest'

function frame() {
  const iframe = document.createElement('iframe')
  document.body.appendChild(iframe)
  return iframe.contentWindow!
}

afterEach(() => {
  cleanup()
  document.querySelectorAll('iframe').forEach((node) => node.remove())
  vi.restoreAllMocks()
})

test('selection and Dimensions tolerate a window shim without a document', () => {
  vi.stubGlobal('window', {})
  vi.stubGlobal('document', undefined)
  try {
    expect(isSelectionValid()).toBe(false)
    expect(Dimensions.get('window').width).toBe(0)
    Dimensions.addEventListener('change', vi.fn()).remove()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('selection changes from text fields use the host document for paths and selection', () => {
  const doc = frame().document
  const selected = doc.createElement('span')
  selected.textContent = 'Selected'
  setResponderId(selected, 1)
  doc.body.append(selected)
  const range = doc.createRange()
  range.selectNodeContents(selected.firstChild!)
  doc.getSelection()!.addRange(range)
  for (const target of [doc, doc.createElement('input'), doc.createElement('textarea')]) {
    const event = { type: 'selectionchange', target }
    expect(getResponderPaths(event).nodePath).toEqual([selected])
    expect(hasValidSelection(event)).toBe(true)
  }
})

test('responders in separate documents own independent gestures and listeners', () => {
  const target = frame()
  const mainRelease = vi.fn()
  const frameRelease = vi.fn()
  const terminate = vi.fn()
  function HitArea({ release }: { release: () => void }) {
    const ref = useRef<HTMLDivElement>(null)
    useResponderEvents(ref, {
      onStartShouldSetResponder: () => true,
      onResponderRelease: release,
      onResponderTerminate: terminate,
    })
    return <div ref={ref} data-testid="target" />
  }
  const remove = vi.spyOn(target.document, 'removeEventListener')
  const view = render(
    <>
      <HitArea release={mainRelease} />
      {createPortal(<HitArea release={frameRelease} />, target.document.body)}
    </>
  )
  const inside = target.document.querySelector('[data-testid="target"]')!
  const outside = view.getByTestId('target')
  fireEvent.mouseDown(outside)
  fireEvent.mouseDown(inside)
  fireEvent.mouseUp(inside)
  expect(frameRelease).toHaveBeenCalledOnce()
  expect(mainRelease).not.toHaveBeenCalled()
  fireEvent.mouseUp(outside)
  expect(mainRelease).toHaveBeenCalledOnce()
  fireEvent.mouseDown(inside)
  target.dispatchEvent(new Event('blur'))
  expect(terminate).toHaveBeenCalledOnce()
  view.unmount()
  expect(remove).toHaveBeenCalledWith('mousedown', expect.any(Function))
})

test('keyboard presses complete and clean up in the host document', () => {
  const target = frame()
  const press = vi.fn()
  function KeyTarget() {
    const ref = useRef<HTMLDivElement>(null)
    const { onKeyDown } = usePressEvents(ref, { onPress: press })
    return <div ref={ref} role="button" tabIndex={0} onKeyDown={onKeyDown} />
  }
  const view = render(createPortal(<KeyTarget />, target.document.body))
  const button = target.document.querySelector('[role="button"]')!
  fireEvent.keyDown(button, { key: 'Enter' })
  fireEvent.keyUp(document.body, { key: 'Enter' })
  expect(press).not.toHaveBeenCalled()
  fireEvent.keyUp(button, { key: 'Enter' })
  expect(press).toHaveBeenCalledOnce()
  fireEvent.keyDown(button, { key: 'Enter' })
  view.unmount()
  fireEvent.keyUp(target.document.body, { key: 'Enter' })
  expect(press).toHaveBeenCalledOnce()
})

test('Dimensions reads and subscribes to the requested window only', () => {
  const target = frame()
  const root = target.document.documentElement
  const width = vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(330)
  expect(Dimensions.get('window', target).width).toBe(330)
  const change = vi.fn()
  const remove = vi.spyOn(target, 'removeEventListener')
  const subscription = Dimensions.addEventListener('change', change, target)
  window.dispatchEvent(new Event('resize'))
  expect(change).not.toHaveBeenCalled()
  width.mockReturnValue(420)
  target.dispatchEvent(new Event('resize'))
  expect(change.mock.calls[0][0].window.width).toBe(420)
  subscription.remove()
  expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
})
