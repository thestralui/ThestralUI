import { Text, View } from 'thestralui/tailwind'
import { BodyTextProvider } from 'thestralui/unstyled'

export function TailwindViewTextFixture() {
  return (
    <BodyTextProvider>
      <View testID="reading-pane" className="flex-row">
        <Text className="font-bold">New message</Text>
      </View>
    </BodyTextProvider>
  )
}
