import '@testing-library/jest-dom'
import { fireEvent, render, within } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, test } from 'vitest'
import { Chart } from '@thestralui/ui/components/data-display/chart/chart.parts'
import {
  chartModel,
  type ChartMark,
  type ChartProps,
} from '@thestralui/ui/components/data-display/chart/chart.model'

const config = createThestralUI(getDefaultThestralUIConfig())
const props: ChartProps = {
  label: 'Visitors',
  xAxisLabel: 'Time',
  yAxisLabel: 'Count',
  summary: 'Most visits at noon',
  data: [
    { label: 'Ten', value: -2 },
    { label: 'Noon', value: 6, valueLabel: '6 visits' },
    { label: 'One', value: 4 },
    { label: 'Unknown', value: NaN },
  ],
  mark: 'bar',
}
const renderChart = (mark: ChartMark) => (
  <ThestralUIProvider config={config}>
    <Chart {...props} mark={mark} direction="rtl" />
  </ThestralUIProvider>
)

test('all marks share the localized accessible data and keep categories in reading order', () => {
  const tree = render(renderChart('bar'))
  const figure = tree.getByRole('figure', { name: 'Visitors' })
  expect(figure).toHaveAccessibleDescription('Most visits at noon')
  const table = within(tree.getByRole('table', { name: 'Visitors' }))
  expect(table.getAllByRole('rowheader').map((e) => e.textContent)).toEqual([
    'Ten',
    'Noon',
    'One',
  ])
  expect(table.getByRole('cell', { name: '6 visits' })).toBeInTheDocument()
  const bars = figure.querySelectorAll('rect')
  expect(bars).toHaveLength(3)
  expect(Number(bars[0].getAttribute('x'))).toBeGreaterThan(
    Number(bars[2].getAttribute('x'))
  )
  expect(Number(bars[0].getAttribute('y'))).toBeCloseTo(
    Number(bars[1].getAttribute('y')) + Number(bars[1].getAttribute('height'))
  )
  fireEvent.focus(figure)
  fireEvent.keyDown(figure, { key: 'ArrowLeft' })
  expect(tree.getByRole('status')).toHaveTextContent('Noon · 6 visits')
  fireEvent.keyDown(figure, { key: 'End' })
  expect(tree.getByRole('status')).toHaveTextContent('One · 4')
  fireEvent.blur(figure)
  for (const [mark, selector, count] of [
    ['line', 'polyline', 1],
    ['area', 'polygon', 1],
    ['point', 'circle', 3],
  ] as const) {
    tree.rerender(renderChart(mark))
    expect(figure.querySelectorAll(selector)).toHaveLength(count)
  }
})

test('empty, constant and out-of-domain data always have a usable numeric scale', () => {
  expect(chartModel({ ...props, data: [] })).toMatchObject({
    low: 0,
    high: 1,
    points: [],
  })
  expect(chartModel({ ...props, data: [{ label: 'One', value: 0 }] })).toMatchObject({
    low: 0,
    high: 1,
  })
  expect(chartModel({ ...props, domain: [12, 10] })).toMatchObject({ low: -2, high: 6 })
  expect(chartModel({ ...props, domain: [-10, 3] })).toMatchObject({ low: -10, high: 6 })
})
