'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { Gauge as DrawnGauge, GaugeGroup as DrawnGroup } from './drawn-gauge'
import { Readings, SingleReading } from './gauge-layout'
import { SystemMeter, SystemGroup } from './system-gauge'
import type { GaugeGroupProps, GaugeProps } from './adaptive-gauge.types'

export type { GaugeGroupProps, GaugeProps, Reading } from './adaptive-gauge.types'

export function Gauge({ native, ...props }: GaugeProps) {
  return useLook(native) ? (
    <SingleReading {...props} meter={SystemMeter} />
  ) : (
    <DrawnGauge {...props} />
  )
}

export function GaugeGroup({ native, ...props }: GaugeGroupProps) {
  return useLook(native) ? (
    <Readings {...props} meter={SystemMeter} group={SystemGroup} />
  ) : (
    <DrawnGroup {...props} />
  )
}
