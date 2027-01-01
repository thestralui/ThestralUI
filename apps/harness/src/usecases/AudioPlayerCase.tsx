import { YStack } from 'thestralui'
import { AudioPlayerFixture } from '../families/AudioPlayerFixture'

export function AudioPlayerCase() {
  return (
    <YStack width="100%" maxWidth={440} padding={16}>
      <AudioPlayerFixture />
    </YStack>
  )
}
