import { useState } from 'react'
import { Button, Input, Popover, ScrollView, Text, YStack } from 'thestralui'
import { Drawer } from 'thestralui/drawer'

const stops = [
  'Market Square',
  'Old Town',
  'Victoria Park',
  'Hill Street',
  'New Bridge',
  'Riverside',
  'Museum',
  'City Hall',
  'West Park',
  'Union Station',
]

export function DrawerFixture() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const matches = stops.filter((stop) =>
    stop.toLowerCase().includes(filter.toLowerCase())
  )
  return (
    <Drawer
      label="Filters"
      testID="drawer-drawn"
      native={false}
      renderPanel={(close) => (
        <YStack gap={12}>
          <Text>Stop name</Text>
          <Input
            testID="drawer-query"
            aria-label="Stop name"
            placeholder="Search stops"
            value={query}
            onChangeText={setQuery}
          />
          <Popover placement="bottom">
            <Popover.Trigger asChild>
              <Button testID="drawer-help">Search tips</Button>
            </Popover.Trigger>
            <Popover.Content
              trapFocus
              gap={12}
              padding={16}
              maxWidth={240}
              borderWidth={1}
              borderColor="border-color"
            >
              <Text testID="drawer-tip">Try Park to see both stops near a park.</Text>
              <Popover.Close asChild>
                <Button>Got it</Button>
              </Popover.Close>
            </Popover.Content>
          </Popover>
          <Button
            testID="drawer-apply"
            onPress={() => {
              setFilter(query.trim())
              close()
            }}
          >
            Apply filters
          </Button>
        </YStack>
      )}
    >
      <YStack gap={8} paddingBlock={12}>
        <Text testID="drawer-count" fontWeight="600">
          {`Route stops (${matches.length})`}
        </Text>
        <ScrollView testID="drawer-results" height={180} aria-label="Route stops">
          {matches.map((stop) => (
            <Text key={stop} paddingBlock={12}>
              {stop}
            </Text>
          ))}
        </ScrollView>
      </YStack>
    </Drawer>
  )
}
