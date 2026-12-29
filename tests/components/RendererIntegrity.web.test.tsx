import { debugDismissableLayers } from 'thestralui/unstyled'
import { safePolygon } from '../../packages/thestralui/src/setup/positioning/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { ResponderTouchHistoryStore } from '../../packages/platforms/web/src/input/responder/ResponderTouchHistoryStore'
import { Avatar } from '@thestralui/ui/components/media/avatar/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI, Text } from 'thestralui/styling'
import { injectStyles as injectCoreStyles } from '@thestralui/web/styling/inject-styles'
import { injectStyles as injectWebStyles } from '@thestralui/web/styling/inject-styles'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

it('keeps private labels as text, unsafe avatar URLs off the DOM, and render data out of I/O', () => {
  const marker = 'private-render-fixture'
  const label = '<em>' + marker + '</em>'
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  const fetch = vi
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('Unexpected fetch'))
  const xhr = vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {})
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {})
  const logs = (['log', 'debug', 'info', 'warn', 'error'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => {})
  )
  try {
    flushSync(() =>
      root.render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Text>{label}</Text>
          <Avatar>
            <Avatar.Image src={'java\tscript:' + marker} />
            <Avatar.Fallback>Fallback</Avatar.Fallback>
          </Avatar>
        </ThestralUIProvider>
      )
    )
    expect(host.textContent).toContain(label)
    expect(host.querySelector('em')).toBeNull()
    expect(host.querySelector('img')).toBeNull()
    expect(host.textContent).toContain('Fallback')
    for (const element of host.querySelectorAll('*')) {
      for (const attribute of element.attributes)
        expect(attribute.value).not.toContain(marker)
    }
    expect(fetch).not.toHaveBeenCalled()
    expect(xhr).not.toHaveBeenCalled()
    expect(storage).not.toHaveBeenCalled()
    for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(marker)
  } finally {
    flushSync(() => root.unmount())
    host.remove()
    vi.restoreAllMocks()
  }
})

it.each([
  ['core', injectCoreStyles],
  ['web', injectWebStyles],
] as const)(
  '%s stylesheet updates preserve CSS as a text node',
  (filePath, injectStyles) => {
    const html = vi.spyOn(Element.prototype, 'innerHTML', 'set')
    try {
      injectStyles({ filePath, css: '.fixture { color: red; }' })
      const style = document.head.querySelector('style[data-file="' + filePath + '"]')
      expect(style?.textContent).toContain('red')
      injectStyles({ filePath, css: '.fixture { color: blue; }' })
      expect(style?.firstChild?.nodeType).toBe(Node.TEXT_NODE)
      expect(style?.textContent).toContain('blue')
      expect(html).not.toHaveBeenCalled()
      style?.remove()
    } finally {
      html.mockRestore()
    }
  }
)

it('writes the select scrollbar stylesheet through a text node', () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  const html = vi.spyOn(Element.prototype, 'innerHTML', 'set')
  try {
    flushSync(() =>
      root.render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Select>
            <Select.Viewport />
          </Select>
        </ThestralUIProvider>
      )
    )
    const style = [...host.querySelectorAll('style')].find((el) =>
      el.textContent?.includes('[data-select-viewport]::-webkit-scrollbar')
    )
    expect(style?.firstChild?.nodeType).toBe(Node.TEXT_NODE)
    expect(style?.textContent).toContain('scrollbar-width: none')
    expect(html.mock.calls.flat().join('')).not.toContain('[data-select-viewport]')
  } finally {
    flushSync(() => root.unmount())
    html.mockRestore()
  }
})

it('replaces the debug SVG shapes on each safe-polygon mouse move', () => {
  const reference = document.createElement('button')
  const floating = document.createElement('div')
  reference.getBoundingClientRect = () => new DOMRect(0, 0, 40, 20)
  floating.getBoundingClientRect = () => new DOMRect(0, 40, 40, 30)
  const move = safePolygon({ __debug: true, requireIntent: false })({
    x: 20,
    y: 20,
    placement: 'bottom',
    elements: { reference, domReference: reference, floating },
    onClose: () => {},
  })
  const html = vi.spyOn(Element.prototype, 'innerHTML', 'set')
  const pointer = (x: number, y: number) =>
    new MouseEvent('mousemove', { clientX: x, clientY: y })
  try {
    move(pointer(20, 26))
    const overlay = document.getElementById('__safe-polygon-debug')!
    const oldShape = overlay.firstElementChild
    move(pointer(22, 31))
    expect(overlay.children).toHaveLength(4)
    expect(overlay.contains(oldShape)).toBe(false)
    expect(overlay.lastElementChild?.getAttribute('cx')).toBe('22')
    expect(html).not.toHaveBeenCalled()
  } finally {
    move(pointer(200, 200))
    html.mockRestore()
  }
})

it('keeps dismissable and partial-touch diagnostics in development', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const touch = {
    identifier: 1,
    pageX: 30,
    pageY: 40,
    timestamp: 12,
    force: 1,
    locationX: 30,
    locationY: 40,
    target: document.body,
  }
  const event = {
    ...touch,
    changedTouches: [touch],
    touches: [],
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
  }
  try {
    expect(debugDismissableLayers()).toEqual([])
    const store = new ResponderTouchHistoryStore()
    store.recordTouchTrack('touchmove', event)
    store.recordTouchTrack('touchend', event)
    expect(store.touchHistory.touchBank).toEqual([])
    expect(log).toHaveBeenCalledTimes(process.env.NODE_ENV === 'production' ? 0 : 1)
    expect(warn).toHaveBeenCalledTimes(process.env.NODE_ENV === 'production' ? 0 : 2)
  } finally {
    log.mockRestore()
    warn.mockRestore()
  }
})
