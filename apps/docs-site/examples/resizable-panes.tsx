import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { ResizablePanes } from 'thestralui/resizable-panes'

export const summary = 'Adjust the space shared by a folder and its document preview.'
export const variants =
  'Choose vertical for a top and bottom split. Set minFirst and minSecond to keep each pane readable.'
export const accessibility =
  'Focus the separator and use the arrow keys or the size buttons. Home and End reach the limits. Enter returns to an even split.'

export default function Example() {
  const [width, setWidth] = useState(40)
  return (
    <YStack gap={12} width="100%">
      <ResizablePanes
        label="Travel folder"
        style={{ height: 240 }}
        value={width}
        onValueChange={setWidth}
        first={
          <YStack padding={12} gap={8}>
            <Text fontWeight="600">Travel</Text>
            <Text>City walk</Text>
            <Text>Train times</Text>
            <Text>Tickets</Text>
          </YStack>
        }
        second={
          <YStack padding={12} gap={8}>
            <Text fontWeight="600">City walk</Text>
            <Text>Meet at the clock tower, then follow the water to the old market.</Text>
          </YStack>
        }
      />
      <Text>{`Preferred folder width · ${Math.round(width)}%`}</Text>
    </YStack>
  )
}
