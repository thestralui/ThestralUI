import { YStack } from 'thestralui'
import { MediaPickerFixture } from '../families/MediaPickerFixture'

export function MediaPickerCase() {
  return (
    <YStack width="100%" maxWidth={440} padding={16}>
      <MediaPickerFixture />
    </YStack>
  )
}
