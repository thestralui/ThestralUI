import { useState } from 'react'
import { Animate, Button, Text, YStack } from 'thestralui'

export const summary = 'Show or hide a route note while its transition runs.'
export const variants =
  'Use lazyMount to defer the first mount or keepChildrenMounted to preserve child state.'
export const accessibility =
  'Expose the control state with aria-expanded and keep the toggle reachable after the note closes.'

export default function Example() {
  const [present, setPresent] = useState(true)
  return (
    <YStack gap={12}>
      <Button aria-expanded={present} onPress={() => setPresent(!present)}>
        Trail note
      </Button>
      <Animate type="presence" present={present}>
        <Text key="note" transition="quick" opacity="1 enter:0 exit:0">
          The last water stop is at kilometer six.
        </Text>
      </Animate>
    </YStack>
  )
}
