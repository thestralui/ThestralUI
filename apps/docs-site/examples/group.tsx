import { useState } from 'react'
import { Button, Text, XGroup, YStack } from 'thestralui'

export const summary = 'Group related map controls and share their edge treatment.'
export const variants =
  'XGroup arranges items horizontally. YGroup stacks them vertically. Wrap each control in Group.Item.'
export const accessibility =
  'Give the group a name and keep each control independently reachable and understandable.'

export default function Example() {
  const [zoom, setZoom] = useState(3)
  return (
    <YStack gap={12} items="flex-start">
      <XGroup role="group" aria-label="Map zoom">
        <XGroup.Item>
          <Button disabled={zoom <= 1} onPress={() => setZoom(zoom - 1)}>
            Zoom out
          </Button>
        </XGroup.Item>
        <XGroup.Item>
          <Button disabled={zoom >= 6} onPress={() => setZoom(zoom + 1)}>
            Zoom in
          </Button>
        </XGroup.Item>
      </XGroup>
      <Text role="status">Zoom level {zoom}</Text>
    </YStack>
  )
}
