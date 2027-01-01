import { LegendList as List, useIsLastItem } from '@legendapp/list/react'
import { useState } from 'react'
import { Button, FastList, Text, View, YStack } from 'thestralui'

export const summary = 'Scroll through 64 checkpoints in a bounded viewport.'
export const variants =
  'Switch from a vertical route to a right-to-left rail with a custom separator.'
export const accessibility =
  'Each row announces its position and the total number of checkpoints, including rows outside the viewport.'

const renderList = { List, useIsLastItem }
const checkpoints = Array.from({ length: 64 }, (_, index) => `Checkpoint ${index + 1}`)

function CheckpointDivider() {
  return (
    <View aria-hidden w={1} self="stretch" shrink={0} backgroundColor="border-color" />
  )
}

export default function Route() {
  const [horizontal, setHorizontal] = useState(false)
  return (
    <YStack w="100%" maxW={420} gap="3">
      <Button onPress={() => setHorizontal(!horizontal)}>
        {horizontal ? 'Show vertical route' : 'Show right-to-left route'}
      </Button>
      <YStack role="list" aria-label="Route checkpoints">
        <FastList
          renderList={renderList}
          horizontal={horizontal}
          dir={horizontal ? 'rtl' : 'ltr'}
          style={{ height: horizontal ? 64 : 200, width: '100%' }}
          estimatedItemSize={horizontal ? 128 : 40}
          ItemSeparatorComponent={horizontal ? CheckpointDivider : undefined}
          data={checkpoints}
          keyExtractor={(name) => name}
          renderItem={({ item, index }) => (
            <YStack
              role="listitem"
              aria-label={item}
              aria-posinset={index + 1}
              aria-setsize={checkpoints.length}
              w={horizontal ? 128 : '100%'}
              minH={horizontal ? 64 : 40}
              justify="center"
              px="2"
            >
              <Text>{item}</Text>
            </YStack>
          )}
        />
      </YStack>
    </YStack>
  )
}
