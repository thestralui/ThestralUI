import { Image, Text, YStack } from 'thestralui'

export const summary = 'Show a small trail map with an accessible description.'
export const variants =
  'Use objectFit to contain the whole image or cover its frame. Set dimensions to reserve space before it loads.'
export const accessibility =
  'The alternative text describes the crossing. Keep essential directions available as text nearby.'

const map =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAMAAABcOc2zAAAAD1BMVEXt68ihv5CBo4BMg6XJjlrPE7HmAAAAQklEQVR42l2OAQ4AIAgCFfn/m4u0snBz46aomeTu1uSpTjBLBOgj8gUi1IEPaOES3sSEC+0g1NQTTQrgfEPW9e5TAzefAJ6LUKWXAAAAAElFTkSuQmCC'

export default function Example() {
  return (
    <YStack gap={8}>
      <Image
        src={map}
        width={160}
        height={120}
        objectFit="contain"
        alt="Pixel map of a brown trail crossing a blue stream between woodland patches."
      />
      <Text>Woodland crossing · east approach</Text>
    </YStack>
  )
}
