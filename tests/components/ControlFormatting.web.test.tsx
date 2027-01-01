import '@testing-library/jest-dom'
import { fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { SystemDatePicker } from 'thestralui/glass/native'
import { gaugeReading } from '@thestralui/ui/components/data-display/gauge/gauge.model'
import { chartModel } from '@thestralui/ui/components/data-display/chart/chart.model'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  vi.unstubAllGlobals()
})

test('bounded readings and chart ticks remain meaningful without Intl', () => {
  vi.stubGlobal('Intl', undefined)
  const reading = { label: 'Progress', value: 3, max: 8 }
  expect(gaugeReading(reading).text).toBe('38%')
  expect(gaugeReading({ ...reading, valueLabel: 'Three' }).text).toBe('Three')
  const chart = chartModel({
    label: 'Progress',
    xAxisLabel: 'Step',
    yAxisLabel: 'Count',
    mark: 'bar',
    data: [reading],
  })
  expect(chart.ticks.at(-1)?.label).toBe('3')
  expect(chart.points[0].valueLabel).toBe('3')
})

test.each([
  ['missing', undefined],
  ['empty', {}],
  ['date formatting only', { DateTimeFormat: Intl.DateTimeFormat }],
] as const)(
  'inline dates stay named and selectable with limited Intl (%s)',
  (_, intl) => {
    vi.stubGlobal('Intl', intl)
    const onChange = vi.fn()
    const date = new Date(2024, 1, 28, 12)
    const tree = render(
      <ThestralUIProvider config={config}>
        <SystemDatePicker
          label="Arrival"
          presentation="inline"
          value={date}
          onValueChange={onChange}
        />
      </ThestralUIProvider>
    )
    const last = tree.container.querySelector('[data-day="2024-02-29"]')!
    expect(last.textContent).toBe('29')
    expect(last.getAttribute('aria-label')).toMatch(/2024/)
    expect(tree.container.querySelector('.month strong')).toHaveTextContent('2024')
    const names = tree.container.querySelectorAll('.weekday-short')
    expect(new Set([...names].map((node) => node.textContent)).size).toBe(7)
    fireEvent.click(last)
    expect(onChange).toHaveBeenCalledWith(new Date(2024, 1, 29, 12))
  }
)
