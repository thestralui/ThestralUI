import '@testing-library/jest-dom'

import { Badge } from '@thestralui/private-ui/badge'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)

function provider(children: ReactNode) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

test('updates the visible count at the overflow boundary and exposes the exact count', () => {
  const content = (count: number, label?: string) =>
    provider(
      <Badge count={count} aria-label={label}>
        Pending
      </Badge>
    )
  const view = render(content(0))
  const region = view.getByRole('status', { name: '0' })
  expect(region).toHaveAttribute('aria-live', 'polite')
  expect(region).toHaveTextContent(/^0$/)
  view.rerender(content(99))
  expect(view.getByRole('status', { name: '99' })).toBe(region)
  expect(region).toHaveTextContent(/^99$/)
  view.rerender(content(100))
  expect(view.getByRole('status', { name: '100' })).toBe(region)
  expect(region).toHaveTextContent(/^99\+$/)
  view.rerender(content(123, '123 unread messages'))
  expect(region).toHaveAccessibleName('123 unread messages')
  expect(region).toHaveTextContent(/^99\+$/)
})

test('localizes the overflow label and keeps the exact count accessible', () => {
  const view = render(
    provider(
      <>
        <Badge count={100} />
        <Badge count={99} overflowLabel="Plus de 99" />
        <Badge count={125} overflowLabel="Plus de 99" />
        <Badge count={126} overflowLabel="Plus de 99" aria-label="126 messages non lus" />
      </>
    )
  )
  expect(view.getByRole('status', { name: '100' })).toHaveTextContent(/^99\+$/)
  expect(view.getByRole('status', { name: '99' })).toHaveTextContent(/^99$/)
  expect(view.getByRole('status', { name: '125' })).toHaveTextContent(/^Plus de 99$/)
  expect(view.getByRole('status', { name: '126 messages non lus' })).toHaveTextContent(
    /^Plus de 99$/
  )
})

test('hides decorative dots and announces dots with direct or external names', () => {
  const view = render(
    provider(
      <>
        <Badge data-testid="decoration" dot count={4}>
          Pending
        </Badge>
        <Badge dot aria-label="Available" />
        <span id="connection-state">Connected</span>
        <Badge dot aria-labelledby="connection-state" />
        <span id="connection-detail">today</span>
        <Badge dot accessibilityLabelledBy={['connection-state', 'connection-detail']} />
        <Badge>Draft</Badge>
      </>
    )
  )
  const decorative = view.getByTestId('decoration')
  expect(decorative).toHaveAttribute('aria-hidden', 'true')
  expect(decorative).toBeEmptyDOMElement()
  expect(view.getByRole('status', { name: 'Available' })).toBeEmptyDOMElement()
  expect(view.getByRole('status', { name: 'Connected' })).toBeEmptyDOMElement()
  const linked = view.getByRole('status', { name: 'Connected today' })
  expect(linked).toHaveAttribute('aria-labelledby', 'connection-state connection-detail')
  expect(linked).not.toHaveAttribute('accessibilitylabelledby')
  expect(view.getAllByRole('status')).toHaveLength(3)
  expect(view.getByText('Draft')).toBeVisible()
})

test('pins overlays to the logical start and end edges', () => {
  const view = render(
    provider(
      <div dir="rtl" style={{ position: 'relative' }}>
        <Badge data-testid="start" dot placement="top-start" />
        <Badge data-testid="end" dot placement="top-end" />
      </div>
    )
  )
  const start = getComputedStyle(view.getByTestId('start'))
  const end = getComputedStyle(view.getByTestId('end'))
  expect(start.position).toBe('absolute')
  expect(end.position).toBe('absolute')
  expect(start.insetInlineStart).toBe('0px')
  expect(end.insetInlineEnd).toBe('0px')
})
