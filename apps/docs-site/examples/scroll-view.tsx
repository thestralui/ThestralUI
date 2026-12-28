import { ScrollView, Text, YStack } from 'thestralui'

export const summary = 'Keep a longer list of entries inside a fixed-height reading area.'
export const variants =
  'The default axis is vertical. Use horizontal for a single scrolling row and scrollEnabled to control scrolling.'
export const accessibility =
  'Give the scroll region a name and a tab stop so keyboard users can reach it and scroll with the arrow keys.'

export default function Example() {
  return (
    <ScrollView h={104} role="region" aria-label="Reading itinerary" tabIndex={0}>
      <YStack gap="3" p="2">
        {[
          'Arrival',
          'Orientation',
          'Archive visit',
          'Reading hour',
          'Discussion',
          'Departure',
        ].map((stop) => (
          <Text key={stop}>{stop}</Text>
        ))}
      </YStack>
    </ScrollView>
  )
}
