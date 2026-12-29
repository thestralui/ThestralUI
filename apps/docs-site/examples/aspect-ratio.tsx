import { useState } from 'react'
import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { Button, Text, YStack } from 'thestralui'

export const summary = 'Keep a preview at the same proportions as its width changes.'
export const variants =
  'Use a ratio of 1 for a square or 16 / 9 for a landscape frame. Pass a size token to set the width from your theme.'
export const accessibility =
  'The frame leaves its children exposed to assistive technology. Describe an image with alt text on the image itself.'

export default function Example() {
  const [wide, setWide] = useState(true)
  return (
    <YStack w={240} maxW="100%" gap="3">
      <AspectRatio
        id="format-preview"
        ratio={wide ? 16 / 9 : 1}
        backgroundColor="background-hover"
        rounded="4"
      >
        <YStack flex={1} items="center" justify="center">
          <Text role="status">{wide ? '16:9' : '1:1'}</Text>
        </YStack>
      </AspectRatio>
      <Button size="sm" aria-controls="format-preview" onPress={() => setWide(!wide)}>
        {wide ? 'Switch to square' : 'Switch to landscape'}
      </Button>
    </YStack>
  )
}
