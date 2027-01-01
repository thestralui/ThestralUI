import { YStack } from 'thestralui'
import { QRCodeFixture } from '../families/QRCodeFixture'

export function QRCodeCase() {
  return (
    <YStack width="100%" maxWidth={440} padding={16}>
      <QRCodeFixture />
    </YStack>
  )
}
