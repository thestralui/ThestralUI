import { YStack } from 'thestralui'
import { CarouselFixture } from '../families/CarouselFixture'

export function CarouselCase() {
  return (
    <YStack width="100%" maxWidth={440} padding={16}>
      <CarouselFixture />
    </YStack>
  )
}
