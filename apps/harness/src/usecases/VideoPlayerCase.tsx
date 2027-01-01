import { YStack } from 'thestralui'
import { VideoPlayerFixture } from '../families/VideoPlayerFixture'

export function VideoPlayerCase() {
  return (
    <YStack width="100%" maxWidth={384} padding={16}>
      <VideoPlayerFixture />
    </YStack>
  )
}
