import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Chart, type ChartProps } from 'thestralui/chart'
import { Chart as FixedChart } from 'thestralui/chart/same-style'
import { MessageProvider } from 'thestralui/styling'
import { wrap } from './controlFixture'

afterEach(cleanup)

const series: ChartProps = {
  label: 'Sales',
  summary: 'High on Monday',
  xAxisLabel: 'Day',
  yAxisLabel: 'Receipts',
  mark: 'bar',
  data: [
    { label: 'Sun', value: -1 },
    { label: 'Mon', value: 4, valueLabel: '4 items' },
    { label: 'Tue', value: NaN },
    { label: 'Wed', value: 2 },
  ],
}

test('draws all marks against one baseline and browses RTL values in visual order', () => {
  const view = render(
    wrap(<Chart {...series} direction="rtl" yAxisPosition="trailing" domain={[0, 2]} />)
  )
  const figure = view.getByRole('figure', { name: 'Sales' })
  expect(view.queryByRole('tooltip')).toBeNull()
  expect(figure.querySelector('circle')).toBeNull()
  const bars = Array.from(figure.querySelectorAll('path'), (bar) => {
    const path = bar.getAttribute('d')!
    expect(path).toMatch(/^M[^V]+V[^Q]+Q[^H]+H[^Q]+Q[^V]+V[^Z]+Z$/)
    return path.slice(1).split('V')[0]!.split(' ').map(Number)
  })
  expect(bars).toHaveLength(3)
  expect(bars[0]![0]).toBeGreaterThan(bars[1]![0]!)
  expect(bars[0]![1]).toBe(bars[1]![1])
  fireEvent.keyDown(figure, { key: 'ArrowLeft' })
  expect(view.getByRole('status')).toHaveTextContent('Mon · 4 items')
  fireEvent.keyDown(figure, { key: 'End' })
  expect(view.getByRole('status')).toHaveTextContent('Wed · 2')
  fireEvent.click(view.getByRole('button', { name: 'Show data' }))
  expect(view.getAllByRole('rowheader').map((n) => n.textContent)).toEqual([
    'Sun',
    'Mon',
    'Wed',
  ])
  fireEvent.click(view.getByRole('button', { name: 'Hide data' }))
  expect(view.queryByRole('table')).toBeNull()
  for (const [mark, selector] of [
    ['line', 'polyline'],
    ['area', 'polygon'],
    ['point', 'circle'],
  ] as const) {
    view.rerender(wrap(<FixedChart {...series} mark={mark} />))
    expect(view.container.querySelector(selector)).toBeTruthy()
  }
})

test('keeps summary through empty and failed states and renders a single finite dot', () => {
  const view = render(
    wrap(<Chart {...series} native data={[{ label: 'x', value: Infinity }]} />)
  )
  expect(view.getByText('Nothing here')).toBeVisible()
  view.rerender(wrap(<Chart {...series} error="Offline" loading />))
  expect(view.getByText('High on Monday')).toBeVisible()
  expect(view.getByRole('alert')).toHaveTextContent('Offline')
  expect(view.queryByRole('figure')).toBeNull()
  view.rerender(
    wrap(<Chart {...series} locale="hi-IN-u-nu-deva" data={[{ label: 'x', value: 0 }]} />)
  )
  expect(view.queryByRole('status')).toBeNull()
  fireEvent.keyDown(view.getByRole('figure'), { key: 'Home' })
  expect(view.getByRole('status')).toHaveTextContent('x · ०')
  expect(view.container.querySelector('circle')).toBeTruthy()
  expect(view.container.innerHTML).not.toContain('NaN')
})

test('windows ten thousand repeated labels and discloses rows in independent groups of fifty', () => {
  const data = Array.from({ length: 10000 }, (_, value) => ({ label: 'Sample', value }))
  const view = render(
    wrap(
      <MessageProvider messages={{ 'chart.showData': 'Values' }}>
        <Chart {...series} data={data} mark="line" locale="en-US" />
      </MessageProvider>
    )
  )
  const figure = view.getByRole('figure')
  expect(
    figure.querySelector('polyline')?.getAttribute('points')?.split(' ')
  ).toHaveLength(500)
  fireEvent.keyDown(figure, { key: 'End' })
  expect(view.getByRole('status')).toHaveTextContent('Sample · 9,999')
  fireEvent.keyDown(figure, { key: 'Home' })
  fireEvent.click(view.getByRole('button', { name: 'Next' }))
  expect(view.getByRole('status')).toHaveTextContent('Sample · 500')
  fireEvent.click(view.getByRole('button', { name: 'Values' }))
  expect(view.getAllByRole('cell')).toHaveLength(50)
  fireEvent.click(view.getAllByRole('button', { name: 'Next' })[1]!)
  expect(view.getAllByRole('cell')[0]).toHaveTextContent('50')
})
