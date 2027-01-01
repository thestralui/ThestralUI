import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { afterEach, expect, test, vi } from 'vitest'
import { Gauge, GaugeGroup } from 'thestralui/gauge'
import { Gauge as Fixed, GaugeGroup as FixedGroup } from 'thestralui/gauge/same-style'
import { MessageProvider } from 'thestralui/styling'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)

afterEach(cleanup)

test('clamps both meter looks, localizes percentages and rejects unavailable readings', () => {
  const view = render(
    wrap(
      <>
        <Gauge native={['web']} label="Heat" value={190} max={120} valueLabel="High" />
        <Gauge
          native="ios"
          label="Cold"
          value={-100}
          min={-12}
          direction="rtl"
          locale="ar-EG-u-nu-arab"
        />
        <MessageProvider messages={{ 'gauge.unavailable': 'Indisponible' }}>
          <Gauge native label="Offline" value={NaN} />
          <Fixed label="Closed" value={0} min={1} max={1} />
        </MessageProvider>
      </>
    )
  )
  expect(view.getAllByRole('meter')).toHaveLength(2)
  const heat = view.getByRole('meter', { name: 'Heat' })
  expect(heat.tagName).toBe('METER')
  expect(heat).toHaveAttribute('value', '120')
  expect(heat).toHaveAttribute('aria-valuetext', 'High')
  expect(view.getByRole('meter', { name: 'Cold' })).toHaveAttribute(
    'aria-valuenow',
    '-12'
  )
  expect(
    view.getByRole('meter', { name: 'Cold' }).getAttribute('aria-valuetext')
  ).toContain('٠')
  expect(view.getAllByText(/Indisponible/)).toHaveLength(2)
})

test('draws true circular lengths at zero, half and full', () => {
  const view = render(
    wrap(
      <FixedGroup
        spacing={8}
        readings={[0, 50, 100].map((value) => ({
          value,
          label: String(value),
          variant: 'circular',
        }))}
      />
    )
  )
  const rings = view.container.querySelectorAll('svg')
  expect(rings).toHaveLength(3)
  expect(rings[0]!.querySelectorAll('circle')).toHaveLength(1)
  for (const i of [1, 2]) {
    const fill = rings[i]!.querySelector('circle + circle')!
    expect(parseFloat(fill.getAttribute('stroke-dasharray')!)).toBeCloseTo(
      i * 20 * Math.PI
    )
    expect(fill).toHaveAttribute('transform', 'rotate(-90 24 24)')
  }
})

test('keeps every group member while loading and replaces stale tracks on error', () => {
  const readings = Array.from({ length: 51 }, (_, value) => ({
    label: 'Sensor ' + value,
    value,
  }))
  const view = render(wrap(<GaugeGroup spacing={10} readings={readings} loading />))
  expect(view.getAllByRole('meter')).toHaveLength(51)
  expect(view.getByRole('status')).toHaveTextContent('Loading')
  view.rerender(
    wrap(<GaugeGroup spacing={10} readings={readings} error="Offline" loading />)
  )
  expect(view.getByRole('alert')).toHaveTextContent('Offline')
  expect(view.queryByRole('meter')).toBeNull()
  view.rerender(wrap(<GaugeGroup spacing={10} readings={[]} emptyText="No sensors" />))
  expect(view.getByText('No sensors')).toBeVisible()
})
