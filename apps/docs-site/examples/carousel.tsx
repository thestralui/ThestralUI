import { Text, YStack } from 'thestralui'
import { Carousel } from 'thestralui/carousel'

export const summary = 'Browse three stops along a riverside walk, one at a time.'
export const variants =
  'Use defaultPage to start at a particular stop or control page to keep a map in sync.'
export const accessibility =
  'Name the walk and each stop. People can use the navigation buttons without swiping.'

const stops = [
  { id: 'mill', name: 'Old mill', note: 'Follow the towpath past the waterwheel.' },
  { id: 'ford', name: 'Stone ford', note: 'Look for herons on the shallow bank.' },
  { id: 'pier', name: 'Ferry pier', note: 'Catch the ferry back to the village.' },
]

export default function Example() {
  return (
    <YStack width="100%" maxWidth={380} alignItems="stretch">
      <Carousel
        label="Riverside walk"
        items={stops}
        getKey={(stop) => stop.id}
        getLabel={(stop) => stop.name}
        renderItem={(stop) => (
          <YStack
            gap={8}
            padding={20}
            borderRadius={12}
            borderWidth={1}
            borderColor="border-color"
          >
            <Text fontWeight="bold">{stop.name}</Text>
            <Text>{stop.note}</Text>
          </YStack>
        )}
      />
    </YStack>
  )
}
