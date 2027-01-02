import { YStack } from 'thestralui'
import { AudioPlayer } from 'thestralui/audio-player'
import { AudioEngine } from 'thestralui/audio-player/expo'
import { useSample } from './use-sample'
import { chimes } from './chimes'

export function AudioPlayerFixture() {
  const source = useSample('/chimes.wav', chimes)
  return (
    <YStack gap={24}>
      <AudioPlayer
        label="Morning chimes"
        native={false}
        testID="audio-drawn"
        engine={AudioEngine}
        source={source}
        transcript="Four soft chimes rise in pitch."
      />
      <AudioPlayer
        label="Evening chimes"
        native
        testID="audio-system"
        engine={AudioEngine}
        source={source}
        transcript="Four notes, one second apart."
      />
    </YStack>
  )
}
