import { Skeleton } from '@thestralui/private-ui/skeleton'
import { XStack, YStack } from 'thestralui'

export function SkeletonFixture() {
  return (
    <YStack width="100%" maxWidth={360} gap="4">
      <XStack gap="3" items="center">
        <Skeleton shape="circle" size="12" aria-label="Loading author photo" />
        <YStack flex={1}>
          <Skeleton
            shape="text"
            size="sm"
            lines={3}
            aria-label="Loading article summary"
          />
        </YStack>
      </XStack>
      <Skeleton shape="rect" size="20" aria-label="Loading article image" />
    </YStack>
  )
}
