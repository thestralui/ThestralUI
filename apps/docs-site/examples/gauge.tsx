import { Gauge, GaugeGroup } from 'thestralui/gauge'
import { YStack } from 'thestralui'

export const summary = 'Compare a reading with its allowed range.'
export const variants =
  'Use linear, capacity or circular tracks. Group readings with different units.'
export const accessibility =
  'Each meter exposes its label, range and formatted value as one reading.'

export default function Example() {
  return (
    <YStack gap={16}>
      <Gauge label="Storage" value={74} variant="capacity" valueLabel="74 GB of 100 GB" />
      <GaugeGroup
        spacing={16}
        readings={[
          { label: 'Battery', value: 82 },
          { label: 'Backup quota', value: 4, max: 8, variant: 'circular' },
        ]}
      />
    </YStack>
  )
}
