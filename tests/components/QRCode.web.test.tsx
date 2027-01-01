import '@testing-library/jest-dom'
import { act, cleanup, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { QRCode } from 'thestralui/qr-code'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('keeps the quiet zone and exact payload for all correction levels', () => {
  const value = '  أرض ०१  '
  const view = render(wrap(null))
  for (const [level, size, fingerprint] of [
    ['L', 29, 3205497109],
    ['M', 33, 1748822003],
    ['Q', 33, 1963722860],
    ['H', 37, 369134794],
  ] as const) {
    view.rerender(
      wrap(
        <QRCode
          direction="rtl"
          locale="ar-EG"
          label="Ticket"
          value={value}
          errorCorrection={level}
          alternative="Seat B42"
        />
      )
    )
    const image = view.getByRole('img', { name: 'Ticket' })
    const path = image.querySelector('path')!.getAttribute('d')!
    expect(image.querySelector('svg')).toHaveAttribute(
      'viewBox',
      '0 0 ' + size + ' ' + size
    )
    expect(path.startsWith('M4 4h7v1H4z')).toBe(true)
    expect(
      Array.from(path).reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 0)
    ).toBe(fingerprint)
    expect(view.container.innerHTML).not.toContain(value)
  }
})

test('suppresses stale symbols and preserves the alternative', () => {
  const props = { value: 'ticket', label: 'Ticket', alternative: 'Seat B42' }
  const view = render(wrap(<QRCode {...props} />))
  expect(view.getByRole('img')).toBeVisible()
  for (const [changes, message] of [
    [{ size: 32 }, 'More space is needed to show this code'],
    [{ value: 'a'.repeat(3500) }, 'This code contains too much data'],
    [{ value: '🙂'.repeat(1025) }, 'This code contains too much data'],
    [{ loading: true }, 'Loading'],
    [{ loading: true, error: 'Expired' }, 'Expired'],
    [{ value: '', emptyText: 'No ticket' }, 'No ticket'],
  ] as const) {
    view.rerender(wrap(<QRCode {...props} {...changes} />))
    expect(view.queryByRole('img')).toBeNull()
    expect(view.getByText(message)).toBeVisible()
    expect(view.getByText('Seat B42')).toBeVisible()
  }
})

test('hydrates the same local matrix without exposing the payload', async () => {
  const payload = '  Private प्रवेश  '
  const tree = wrap(<QRCode value={payload} label="Ticket" alternative="Seat B42" />)
  const element = document.createElement('div')
  element.innerHTML = renderToString(tree)
  const path = element.querySelector('path')
  expect(path).not.toBeNull()
  expect(element.innerHTML).not.toContain(payload)
  const failures: unknown[] = []
  let root!: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(element, tree, {
      onRecoverableError: (error) => failures.push(error),
    })
  })
  expect(element.querySelector('path')).toBe(path)
  expect(element.innerHTML).not.toContain(payload)
  expect(failures).toEqual([])
  act(() => root.unmount())
})
