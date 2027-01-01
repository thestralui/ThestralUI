import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { Drawer } from 'thestralui/drawer'

const stations = ['All stops', 'Accessible stops', 'Transfer stations']

export const summary = 'Open a side panel, pick a stop filter and return to the route.'
export const variants =
  'Choose start or end for the panel edge. Use open and onOpenChange to decide when to dismiss it.'
export const accessibility =
  'The drawer names its open and close buttons. Escape and Back request dismissal, and the page stays mounted.'

export default function Example() {
  const [filter, setFilter] = useState(stations[0])
  return (
    <Drawer
      label="Filters"
      side="end"
      style={{ height: 280 }}
      renderPanel={(close) => (
        <YStack gap={12}>
          {stations.map((name) => (
            <Button
              key={name}
              onPress={() => {
                setFilter(name)
                close()
              }}
            >
              {name}
            </Button>
          ))}
        </YStack>
      )}
    >
      <YStack paddingBlock={16} gap={8}>
        <Text fontWeight="600">Green line</Text>
        <Text>{filter}</Text>
      </YStack>
    </Drawer>
  )
}
