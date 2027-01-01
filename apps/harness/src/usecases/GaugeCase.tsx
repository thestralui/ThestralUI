import { Gauge } from 'thestralui/gauge'
import { GaugeFixture } from '../families/GaugeFixture'
import { DemoFrame } from '../families/DemoFrame'

export function GaugeCase() {
  return (
    <DemoFrame scrollTestID="display-scroll" maxWidth={460} gap={16}>
      <GaugeFixture />
      <Gauge label="Sensor" value={NaN} />
    </DemoFrame>
  )
}
