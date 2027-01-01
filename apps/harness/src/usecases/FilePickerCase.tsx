import { YStack } from 'thestralui'
import { FilePickerFixture } from '../families/FilePickerFixture'

export function FilePickerCase() {
  return (
    <YStack width="100%" maxWidth={440} padding={16}>
      <FilePickerFixture />
    </YStack>
  )
}
