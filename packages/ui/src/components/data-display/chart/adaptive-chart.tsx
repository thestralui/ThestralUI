'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { ChartFrame } from './drawn-chart'
import { SystemPlot } from './system-plot'
import type { ChartProps } from './adaptive-chart.types'

export type { ChartProps, ChartMark, ChartDatum } from './adaptive-chart.types'

export function Chart({ native, ...props }: ChartProps) {
  const system = useLook(native)
  return <ChartFrame {...props} system={system} host={system ? SystemPlot : undefined} />
}
