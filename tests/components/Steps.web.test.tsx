import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Steps } from 'thestralui/steps'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)

afterEach(cleanup)

const entries = [
  { id: 'a', title: 'Accept', detail: 'Paid' },
  { id: 'b', title: 'Pick up', detail: 'Ready at the desk' },
]

test('clamps completion and announces each step in source order in RTL', () => {
  const props = {
    label: 'Order',
    entries,
    locale: 'ar-EG-u-nu-arab',
    direction: 'rtl' as const,
  }
  const view = render(wrap(<Steps {...props} completed={-1} />))
  const bar = view.getByRole('progressbar')
  expect(bar).toHaveAttribute('aria-valuenow', '0')
  expect(bar).toHaveAttribute('aria-valuetext', '٠ / ٢')
  expect(
    view.getAllByRole('listitem').map((row) => row.getAttribute('aria-current'))
  ).toEqual(['step', null])
  view.rerender(wrap(<Steps {...props} completed={9} />))
  expect(bar).toHaveAttribute('aria-valuenow', '2')
  expect(view.getAllByRole('listitem')[1]).toHaveAccessibleName(/Pick up, Completed/)
  expect(view.container.querySelector('[aria-current]')).toBeNull()
})

test('shows an indeterminate track while loading and preserves confirmed progress on error', () => {
  const retry = vi.fn()
  const props = { label: 'Order', entries, completed: 1, loading: true }
  const view = render(wrap(<Steps {...props} native={['web']} />))
  expect(view.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow')
  view.rerender(wrap(<Steps {...props} error="Offline" onRetry={retry} />))
  expect(view.getByRole('alert')).toHaveTextContent('Offline')
  expect(view.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  fireEvent.click(view.getByRole('button'))
  expect(retry).toHaveBeenCalledTimes(1)
  view.rerender(wrap(<Steps label="Order" entries={[]} completed={0} />))
  expect(view.queryByRole('progressbar')).toBeNull()
  expect(view.getByText('Nothing here')).toBeVisible()
})
