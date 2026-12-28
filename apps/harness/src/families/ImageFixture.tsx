import { TEST_IMAGE_WIDE } from '../usecases/testImage'
import { Image } from 'thestralui'

export function ImageFixture() {
  return (
    <Image
      src={TEST_IMAGE_WIDE}
      alt="Two color bands"
      width={200}
      height={300}
      objectFit="contain"
    />
  )
}
