import { useState } from 'react'
import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  Button,
  Text,
  XStack,
  YStack,
} from 'thestralui'

export const summary =
  'Switch the layout of a route summary without duplicating its content.'
export const variants =
  'Set when to a boolean or a configured media key. Add platform to limit where the target appears.'
export const accessibility =
  'Keep reading order and labels consistent when content moves.'

export default function Example() {
  const [compact, setCompact] = useState(false)
  return (
    <YStack gap={12}>
      <Button aria-pressed={compact} onPress={() => setCompact(!compact)}>
        Compact route summary
      </Button>
      <AdaptParent scope="route-layout">
        <AdaptPortalContents>
          <Text fontWeight="bold">Route 7</Text>
          <Text>Distance: 4 km</Text>
        </AdaptPortalContents>
        <Adapt when={compact}>
          <XStack gap={8}>
            <Adapt.Contents />
          </XStack>
        </Adapt>
      </AdaptParent>
    </YStack>
  )
}
