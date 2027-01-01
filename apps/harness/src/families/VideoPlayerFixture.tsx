import { YStack } from 'thestralui'
import { VideoPlayer } from 'thestralui/video-player'
import { VideoEngine } from 'thestralui/video-player/expo'
import { useSample } from './use-sample'
import { sunrise } from './sunrise'

export function VideoPlayerFixture() {
  const source = useSample('/sunrise.mp4', sunrise)
  return (
    <YStack gap={18}>
      <VideoPlayer
        label="Sunrise"
        native={false}
        testID="video-drawn"
        engine={VideoEngine}
        source={source}
        transcript="A golden sun rises over blue water."
      />
      <VideoPlayer
        label="Morning light"
        native
        testID="video-system"
        engine={VideoEngine}
        source={source}
        transcript="The sky brightens above the sea."
      />
    </YStack>
  )
}
