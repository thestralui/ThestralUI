import { useState } from 'react'
import { Button, Text, Tooltip, YStack } from 'thestralui'

export const summary = 'Show a short hint when a bookmark button receives focus or hover.'
export const variants =
  'Set placement for the side of the hint, offset for its distance, and delay to adjust when it appears.'
export const accessibility =
  'Give the trigger a meaningful label before adding the tooltip. Keep essential information and interactive controls outside the hint.'

export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <YStack items="center">
      <Tooltip placement="top" offset={6}>
        <Tooltip.Trigger asChild>
          <Button onPress={() => setSaved(!saved)} aria-pressed={saved}>
            Bookmark
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content backgroundColor="background" p="2" rounded="md">
          <Text>Keep this chapter in your reading list.</Text>
        </Tooltip.Content>
      </Tooltip>
      <Text role="status">{saved ? 'Bookmarked' : 'Unsaved'}</Text>
    </YStack>
  )
}
