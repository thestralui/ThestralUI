import { Gauge, GaugeGroup, type Reading } from 'thestralui/gauge'
import {
  Gauge as FixedGauge,
  GaugeGroup as FixedGroup,
} from 'thestralui/gauge/same-style'
import { YStack } from 'thestralui'

const readings: Reading[] = [
  { label: 'Storage', value: 74, variant: 'capacity', valueLabel: '74 GB of 100 GB' },
  { label: 'Daily quota', value: 4, max: 8, variant: 'circular' },
]

export function GaugeFixture() {
  return (
    <YStack gap={18}>
      <Gauge
        testID="pressure"
        native={false}
        label="Pressure"
        min={0.5}
        max={2.5}
        value={1.25}
        valueLabel="1.25 bar"
      />
      <GaugeGroup testID="storage" native={false} readings={readings} spacing={14} />
      <Gauge testID="system-meter" native label="Signal" value={109} />
      <GaugeGroup testID="system-group" native readings={readings} spacing={14} />
      <FixedGauge
        label="الحصة"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        value={35}
        testID="quota"
      />
      <FixedGroup spacing={12} readings={[{ label: 'Battery', value: 65 }]} />
    </YStack>
  )
}
