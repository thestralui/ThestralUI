import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Timeline } from 'thestralui/timeline'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)

afterEach(cleanup)

test('preserves the order of 200 events and formats dates without a progress bar', () => {
  const entries = Array.from({ length: 200 }, (_, i) => ({
    id: String(i),
    title: 'Event ' + i,
    detail: 'Received',
    at: new Date(2026, 3, 9, 11, 0),
  }))
  const view = render(
    wrap(
      <Timeline
        label="History"
        direction="rtl"
        locale="hi-IN-u-nu-deva"
        entries={[...entries, entries[0]!]}
      />
    )
  )
  const rows = view.getAllByRole('listitem')
  expect(rows).toHaveLength(200)
  expect(rows[0]).toHaveAccessibleName(/Event 0, Received.*२०२६/)
  expect(rows[199]).toHaveAccessibleName(/Event 199/)
  expect(view.queryByRole('progressbar')).toBeNull()
})

test('reports errors before loading and allows the owner to retry', () => {
  const onRetry = vi.fn()
  const view = render(
    wrap(
      <Timeline
        native={['web']}
        label="History"
        entries={[]}
        loading
        error="Failed"
        onRetry={onRetry}
      />
    )
  )
  expect(view.queryByText('Loading')).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Try again' }))
  expect(onRetry).toHaveBeenCalledOnce()
  view.rerender(wrap(<Timeline label="History" entries={[]} emptyText="All clear" />))
  expect(view.getByRole('status')).toHaveTextContent('All clear')
})
