import { RovingFocusGroup, RovingFocusGroupItem } from '@thestralui/roving-focus'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export function RovingFocusDemoFixture() {
  const [view, setView] = useState('Day')
  return (
    <YStack gap="3" p="4">
      <RovingFocusGroup
        orientation="horizontal"
        loop
        flexDirection="row"
        gap="2"
        aria-label="Calendar view"
      >
        {['Day', 'Week', 'Month'].map((name) => (
          <RovingFocusGroupItem
            key={name}
            asChild
            active={view === name}
            tabStopId={name}
          >
            <Button aria-pressed={view === name} onPress={() => setView(name)}>
              {name}
            </Button>
          </RovingFocusGroupItem>
        ))}
      </RovingFocusGroup>
      <Text>{view} view</Text>
    </YStack>
  )
}
