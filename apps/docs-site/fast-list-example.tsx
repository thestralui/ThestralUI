import * as renderList from '../../packages/integrations/rendering/legend-list/src/list'
import { FastList } from '@thestralui/fast-list'
import { useState } from 'react'
import { Button, Text, View, YStack } from 'thestralui'
import { mount } from './mount'

const checkpoints = Array.from({ length: 64 }, (_, index) => `Checkpoint ${index + 1}`)

function CheckpointDivider() {
  return (
    <View aria-hidden w={1} self="stretch" shrink={0} backgroundColor="border-color" />
  )
}

function Route() {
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

mount(Route)
