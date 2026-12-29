import '@testing-library/jest-dom'
import { render } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { expect, test } from 'vitest'
import { Gauge } from '@thestralui/ui/components/data-display/gauge/gauge.parts'
import { gaugeReading } from '@thestralui/ui/components/data-display/gauge/gauge.model'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a gauge updates its bounded numeric reading and its localized description together', () => {
  const tree = (value: number, variant: 'linear' | 'capacity' | 'circular') => (
    <ThestralUIProvider config={config}>
      <Gauge
        label="Offer progress"
        min={-10}
        max={10}
        value={value}
        variant={variant}
        valueLabel={value <= 0 ? 'In progress' : 'Complete'}
        direction="rtl"
      />
    </ThestralUIProvider>
  )
  const scene = render(tree(0, 'linear'))
  const meter = scene.getByRole('meter', { name: 'Offer progress' })
  expect(meter).toHaveAttribute('aria-valuemin', '-10')
  expect(meter).toHaveAttribute('aria-valuemax', '10')
  expect(meter).toHaveAttribute('aria-valuenow', '0')
  expect(meter).toHaveAttribute('aria-valuetext', 'In progress')
  expect(meter).toHaveAttribute('dir', 'rtl')
  scene.rerender(tree(14, 'circular'))
  expect(meter).toHaveAttribute('aria-valuenow', '10')
  expect(meter).toHaveTextContent('Complete')
  expect(meter.querySelector('circle[stroke-dasharray]')).toHaveAttribute(
    'stroke-dasharray',
    '1 1'
  )
  scene.rerender(tree(-20, 'capacity'))
  expect(meter).toHaveAttribute('aria-valuenow', '-10')
})

test('nonfinite values and a degenerate range have a finite empty reading', () => {
  for (const props of [{ value: Number.NaN }, { value: Infinity, min: 2, max: 2 }]) {
    expect(gaugeReading({ label: 'Range', ...props }).fraction).toBe(0)
  }
  expect(gaugeReading({ label: 'Range', min: 4, max: 8, value: 5 }).fraction).toBe(0.25)
})
