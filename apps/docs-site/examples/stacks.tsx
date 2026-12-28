import { Text, XStack, YStack } from 'thestralui'

export const summary = 'Lay out a departure board with a column of timetable rows.'
export const variants =
  'XStack aligns children horizontally, YStack vertically, and ZStack layers children in the same space.'
export const accessibility =
  'Keep the source order in the same sequence as the visual reading order. Layout containers do not need interactive roles.'

export default function Example() {
  return (
    <YStack gap="2" w={184}>
      <Text fontWeight="600">Departures</Text>
      {['09:10', '10:40'].map((time, index) => (
        <XStack key={time} justify="space-between">
          <Text>Platform {index + 1}</Text>
          <Text>{time}</Text>
        </XStack>
      ))}
    </YStack>
  )
}
