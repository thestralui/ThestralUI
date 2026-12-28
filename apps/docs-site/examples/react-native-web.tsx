import { Text, View } from 'thestralui'

export const summary = 'Use the shared View primitive to lay out content on the web.'
export const variants =
  'View shares its web binding with the compatibility package. For interactive or scrolling content, import Button or ScrollView from thestralui.'
export const accessibility =
  'Attach the region’s name to its heading. A layout View needs a role only when it represents a meaningful landmark or control.'

export default function Example() {
  return (
    <View
      role="region"
      aria-labelledby="reading-room"
      p="3"
      borderWidth={1}
      borderColor="border-color"
    >
      <Text id="reading-room" fontWeight="600">
        Reading room
      </Text>
      <Text>Open weekdays, 10 am–6 pm.</Text>
    </View>
  )
}
