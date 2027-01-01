import { YStack } from 'thestralui'
import { ChartFixture } from '../families/ChartFixture'

export function ChartCase() {
  return (
    <YStack width="100%" maxWidth={480} gap={16} padding={16}>
      <ChartFixture />
    </YStack>
  )
}
