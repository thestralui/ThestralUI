import { Gauge } from 'thestralui/gauge'
import { YStack } from 'thestralui'
import { GaugeFixture } from '../families/GaugeFixture'

export function GaugeCase() {
  return (
    <YStack width="100%" maxWidth={460} gap={16} padding={16}>
      <GaugeFixture />
      <Gauge label="Sensor" value={NaN} />
    </YStack>
  )
}
