import { useState } from 'react'
import { Button, Text, XStack, YStack } from 'thestralui'
import { SwipeActionRow } from 'thestralui/swipe-action-row'
import { SwipeActionRow as DrawnRow } from 'thestralui/swipe-action-row/same-style'

export function SwipeActionRowFixture() {
  const [opened, setOpened] = useState(0)
  const [archived, setArchived] = useState(0)
  const [saved, setSaved] = useState(0)
  const open = () => setOpened((count) => count + 1)
  const save = () => setSaved((count) => count + 1)
  return (
    <YStack gap={12}>
      <DrawnRow
        testID="swipe-drawn"
        label="Museum tickets"
        onOpen={open}
        action={{ title: 'Archive', onPress: () => setArchived((count) => count + 1) }}
      >
        <YStack padding={12} gap={4}>
          <Text fontWeight="600">Museum tickets</Text>
          <Text>Saturday, 10 am</Text>
        </YStack>
      </DrawnRow>
      <SwipeActionRow
        testID="swipe-system"
        native
        label="Train passes"
        onOpen={open}
        action={{ title: 'Save', systemImage: 'bookmark', onPress: save }}
        fallback={(onOpen) => (
          <XStack alignItems="center" gap={8}>
            <Button testID="swipe-fallback-open" onPress={onOpen}>
              Train passes
            </Button>
            <Button testID="swipe-fallback-save" onPress={save}>
              Save
            </Button>
          </XStack>
        )}
      >
        <YStack padding={12} gap={4}>
          <Text fontWeight="600">Train passes</Text>
          <Text>Central to Riverside</Text>
        </YStack>
      </SwipeActionRow>
      <Text testID="swipe-summary">
        {`Opened ${opened} · Archived ${archived} · Saved ${saved}`}
      </Text>
    </YStack>
  )
}
