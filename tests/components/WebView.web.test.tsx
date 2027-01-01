import '@testing-library/jest-dom'
import { act, render, fireEvent, waitFor } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { expect, test, vi } from 'vitest'
import { WebView } from 'thestralui/glass/native'
import type {
  WebViewProps,
  WebViewSource,
} from '@thestralui/ui/components/media/web-view/web-view-types'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a custom document placeholder keeps its loading announcement and yields to errors', () => {
  const tree = render(
    <ThestralUIProvider config={config}>
      <WebView
        title="Menu"
        source={{ uri: 'https://example.test/menu' }}
        labels={{ loading: 'Opening menu' }}
        loadingPlaceholder={<span data-testid="menu-placeholder" />}
      />
    </ThestralUIProvider>
  )
  const status = tree.getByRole('status', { name: 'Opening menu' })
  expect(status).toContainElement(tree.getByTestId('menu-placeholder'))
  expect(status.textContent).toBe('')
  fireEvent.error(tree.getByTitle('Menu'))
  expect(tree.queryByTestId('menu-placeholder')).toBeNull()
  expect(tree.getByRole('status')).toHaveTextContent('Unable to load')
  fireEvent.click(tree.getByRole('button', { name: 'Try again' }))
  fireEvent.load(tree.getByTitle('Menu'))
  expect(tree.queryByRole('status')).toBeNull()
})

function scene(
  source: WebViewSource,
  onNavigationStateChange = vi.fn(),
  loadDocument?: WebViewProps['loadDocument']
) {
  return (
    <ThestralUIProvider config={config}>
      <WebView
        title="Venue menu"
        source={source}
        loadDocument={loadDocument}
        onNavigationStateChange={onNavigationStateChange}
      />
    </ThestralUIProvider>
  )
}

test('an embedded document reports loading and errors, and retry loads a fresh frame', () => {
  const change = vi.fn()
  const tree = render(scene({ uri: 'https://example.test/menu' }, change))
  const frame = tree.getByTitle('Venue menu')
  expect(tree.getByRole('status')).toHaveTextContent('Loading')
  expect(frame).toHaveAttribute('src', 'https://example.test/menu')
  expect(frame).toHaveAttribute('sandbox', 'allow-same-origin')
  fireEvent.error(frame)
  expect(tree.getByRole('status')).toHaveTextContent('Unable to load')
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'error' }))
  fireEvent.click(tree.getByRole('button', { name: 'Try again' }))
  const retry = tree.getByTitle('Venue menu')
  expect(retry).not.toBe(frame)
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'loading' }))
  fireEvent.load(retry)
  expect(tree.queryByRole('status')).toBeNull()
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'ready' }))
})

test('in-document links, back and forward remain inside the frame and a new source resets history', () => {
  const change = vi.fn()
  const tree = render(scene({ html: '<h1>Menu</h1>' }, change))
  const frame = tree.getByTitle('Venue menu') as HTMLIFrameElement
  expect(frame).toHaveAttribute('srcdoc', '<h1>Menu</h1>')
  const doc = frame.contentDocument!
  doc.body.innerHTML = '<a href="#dinner">Dinner</a><h2 id="dinner">Evening menu</h2>'
  fireEvent.load(frame)
  expect(tree.queryByRole('button', { name: 'Back' })).toBeNull()
  fireEvent.click(doc.querySelector('a')!)
  expect(change).toHaveBeenLastCalledWith({
    status: 'ready',
    url: 'about:blank#dinner',
    canGoBack: true,
    canGoForward: false,
  })
  fireEvent.click(tree.getByRole('button', { name: 'Back' }))
  expect(change).toHaveBeenLastCalledWith({
    status: 'ready',
    url: 'about:blank',
    canGoBack: false,
    canGoForward: true,
  })
  fireEvent.click(tree.getByRole('button', { name: 'Forward' }))
  expect(change).toHaveBeenLastCalledWith(
    expect.objectContaining({ url: 'about:blank#dinner' })
  )
  expect(tree.getByTitle('Venue menu')).toBe(frame)
  tree.rerender(scene({ uri: 'file:///private/menu' }, change))
  expect(tree.queryByTitle('Venue menu')).toBeNull()
  expect(tree.queryByRole('button', { name: 'Back' })).toBeNull()
  expect(change).toHaveBeenLastCalledWith({
    status: 'error',
    url: 'file:///private/menu',
    canGoBack: false,
    canGoForward: false,
  })
})

test('a reader without navigation status uses the actual response and retains its document base', async () => {
  vi.stubGlobal('PerformanceResourceTiming', class {})
  const url = new URL('/menus/today', window.location.href).href
  const document =
    '<!doctype html><head><template><base href="/unused/"></template><base href="./assets/"><style>p::after { content: "< & >" }</style></head><a href="dinner">Dinner</a>'
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
    .mockResolvedValueOnce(
      new Response(document, {
        headers: { 'content-type': 'text/html; charset=UTF-8' },
      })
    )
  try {
    const tree = render(scene({ uri: url }, undefined, request))
    await tree.findByRole('button', { name: 'Try again' })
    expect(request).toHaveBeenCalledTimes(1)
    fireEvent.click(tree.getByRole('button', { name: 'Try again' }))
    const frame = (await tree.findByTitle('Venue menu')) as HTMLIFrameElement
    await waitFor(() => expect(frame.srcdoc).toContain('/menus/assets/'))
    expect(frame.srcdoc).toBe(
      document.replace('./assets/', new URL('./assets/', url).href)
    )
    expect(frame.srcdoc).toContain('href="dinner"')
    expect(frame).toHaveAttribute('sandbox', 'allow-same-origin')
    fireEvent.load(frame)
    expect(tree.queryByRole('status')).toBeNull()
    expect(request).toHaveBeenCalledTimes(2)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the reader leaves response framing policies with the browser', async () => {
  vi.stubGlobal('PerformanceResourceTiming', class {})
  const url = new URL('/protected/menu', window.location.href).href
  const request = vi.fn().mockResolvedValue(
    new Response('<h1>Private menu</h1>', {
      headers: { 'content-type': 'text/html', 'x-frame-options': 'DENY' },
    })
  )
  try {
    const tree = render(scene({ uri: url }, undefined, request))
    const frame = await tree.findByTitle('Venue menu')
    expect(frame).toHaveAttribute('src', url)
    expect(frame).not.toHaveAttribute('srcdoc')
  } finally {
    vi.unstubAllGlobals()
  }
})

test('native link activation in a script-disabled WebKit document updates its reader history', async () => {
  vi.stubGlobal('PerformanceResourceTiming', class {})
  const url = new URL('/menus/weekday', window.location.href).href
  const request = vi
    .fn()
    .mockResolvedValue(
      new Response('', { headers: { 'content-type': 'application/xhtml+xml' } })
    )
  const schedule = vi.spyOn(window, 'setInterval')
  try {
    const change = vi.fn()
    const tree = render(scene({ uri: url }, change, request))
    const frame = (await tree.findByTitle('Venue menu')) as HTMLIFrameElement
    const doc = frame.contentDocument!
    doc.open()
    doc.write('<a href="#dinner">Dinner</a><h2 id="dinner">Menu</h2>')
    doc.close()
    fireEvent.load(frame)
    const anchor = doc.querySelector('a')!
    expect(anchor.target).toBe('_self')
    expect(anchor.hash).toMatch(/^#reader-/)
    doc.location.hash = anchor.hash
    expect(doc.location.hash).toBe(anchor.hash)
    const read = schedule.mock.calls.find(([, delay]) => delay === 100)?.[0]
    expect(typeof read).toBe('function')
    if (typeof read === 'function') act(() => read())
    await waitFor(() =>
      expect(change).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'ready',
          url: url + '#dinner',
          canGoBack: true,
        })
      )
    )
    fireEvent.click(tree.getByRole('button', { name: 'Back' }))
    expect(change).toHaveBeenLastCalledWith(
      expect.objectContaining({ url, canGoForward: true })
    )
    tree.unmount()
  } finally {
    schedule.mockRestore()
    vi.unstubAllGlobals()
  }
})

test('URI-only navigation embeds a same-origin page directly when no document transport is supplied', () => {
  vi.stubGlobal('PerformanceResourceTiming', class {})
  try {
    const url = new URL('/terms', window.location.href).href
    const tree = render(scene({ uri: url }))
    expect(tree.getByTitle('Venue menu')).toHaveAttribute('src', url)
  } finally {
    vi.unstubAllGlobals()
  }
})

function readDocument(blob: Blob) {
  if (typeof blob.text === 'function') return blob.text()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

test('a Trusted Types page never needs to grant WebView a policy for inline or fetched HTML', async () => {
  const urls = [URL.createObjectURL, URL.revokeObjectURL] as const
  let counter = 0
  const create = vi.fn((_body: Blob) => 'blob:https://example.test/' + ++counter)
  const revoke = vi.fn()
  vi.stubGlobal('trustedTypes', Object.freeze({}))
  vi.stubGlobal('PerformanceResourceTiming', class {})
  URL.createObjectURL = create
  URL.revokeObjectURL = revoke
  const url = new URL('/menus/today', window.location.href).href
  try {
    const tree = render(scene({ html: '<h1>First</h1>' }))
    const first = await tree.findByTitle('Venue menu')
    expect(first).not.toHaveAttribute('srcdoc')
    expect(first).toHaveAttribute('sandbox', 'allow-same-origin')
    expect(first).toHaveAttribute('src', 'blob:https://example.test/1')
    expect(first).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(await readDocument(create.mock.calls[0][0])).toContain(
      '<base href="' + document.baseURI + '">'
    )
    fireEvent.load(first)
    expect(revoke).toHaveBeenCalledWith('blob:https://example.test/1')
    const request = vi.fn().mockResolvedValue(
      new Response('<base href="./assets/"><a href="dinner">Evening</a>', {
        headers: { 'content-type': 'text/html' },
      })
    )
    tree.rerender(scene({ uri: url }, undefined, request))
    const second = await tree.findByTitle('Venue menu')
    expect(revoke).toHaveBeenCalledWith('blob:https://example.test/1')
    expect(second).not.toHaveAttribute('srcdoc')
    expect(second).toHaveAttribute('src', 'blob:https://example.test/2')
    expect(create.mock.calls[1][0].type).toBe('text/html;charset=utf-8')
    expect(await readDocument(create.mock.calls[1][0])).toContain(
      '<base href="' + new URL('./assets/', url).href + '">'
    )
    tree.unmount()
    expect(revoke).toHaveBeenCalledWith('blob:https://example.test/2')
    expect(revoke).toHaveBeenCalledTimes(2)
  } finally {
    ;[URL.createObjectURL, URL.revokeObjectURL] = urls
    vi.unstubAllGlobals()
  }
})
