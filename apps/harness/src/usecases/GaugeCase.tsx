import { Gauge } from 'thestralui/gauge'
import { GaugeFixture } from '../families/GaugeFixture'
import { DisplayFrame } from '../families/DisplayFrame'

export function GaugeCase() {
  return (
    <DisplayFrame maxWidth={460} gap={16}>
      <GaugeFixture />
      <Gauge label="Sensor" value={NaN} />
    </DisplayFrame>
  )
}
