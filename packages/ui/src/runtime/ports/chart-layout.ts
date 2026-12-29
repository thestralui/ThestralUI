import type { ComponentRef } from 'react'

export let observeChart: (
  element: unknown,
  setWidth: (width: number) => void,
  setFontSize: (size: number) => void
) => (() => void) | undefined

export let hasChartFocus: (element: unknown) => boolean

export let chartOffset: (
  node: {
    getBoundingClientRect(): {
      left: number
    }
  },
  clientX: number
) => number

export function bindChartLayout(host: {
  observeChart: typeof observeChart
  hasChartFocus: typeof hasChartFocus
  chartOffset: typeof chartOffset
}) {
  ;({ observeChart, hasChartFocus, chartOffset } = host)
}
