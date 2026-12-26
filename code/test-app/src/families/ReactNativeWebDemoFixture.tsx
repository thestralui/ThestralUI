import {
  ActivityIndicator,
  Image as SwatchImage,
  PanResponder,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from '@thestralui/react-native-web'
import { useCallback, useMemo, useState } from 'react'
import { Text, XStack, YStack } from 'thestralui'
import { TEST_IMAGE_WIDE } from '../usecases/testImage'

const palettes = ['Sunrise', 'Dusk', 'Noon']

export function ReactNativeWebDemoFixture() {
  const [index, select] = useState(0)
  const [query, search] = useState('')
  const [showArt, setShowArt] = useState(true)
  const [loading, setLoading] = useState(true)
  const finishLoad = useCallback(() => setLoading(false), [])
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12,
        onPanResponderRelease: (_, { dx }) => {
          if (Math.abs(dx) > 30)
            select(
              (current) =>
                (current + (dx > 0 ? -1 : 1) + palettes.length) % palettes.length
            )
        },
      }),
    []
  )
  // The swatch has no click action to cancel after a drag.
  const dragHandlers = { ...swipe.panHandlers, onClickCapture: undefined }
  return (
    <YStack p="4" gap="3" width="100%" maxWidth={360}>
      <TextInput
        placeholder="Filter palettes"
        accessibilityLabel="Filter palettes"
        value={query}
        onChangeText={search}
      />
      <ScrollView horizontal>
        {palettes.map(
          (name, i) =>
            name.toLowerCase().includes(query.toLowerCase()) && (
              <Pressable
                key={name}
                onPress={() => select(i)}
                accessibilityState={{ selected: index === i }}
              >
                <Text p="3" bg={index === i ? 'color-5' : 'color-2'}>
                  {name}
                </Text>
              </Pressable>
            )
        )}
      </ScrollView>
      <XStack items="center" gap="2">
        <Switch
          accessibilityLabel="Show swatch"
          value={showArt}
          onValueChange={(visible) => {
            setLoading(visible)
            setShowArt(visible)
          }}
        />
        <Text>Show swatch</Text>
      </XStack>
      <View {...dragHandlers} gap="2">
        <Text>Selected palette · {palettes[index]}</Text>
        {showArt && (
          <>
            {loading && <ActivityIndicator accessibilityLabel="Loading swatch" />}
            <View width={220} height={110} position="relative" overflow="hidden">
              <SwatchImage
                source={{ uri: TEST_IMAGE_WIDE }}
                accessibilityLabel="Colour bands"
                style={{ width: 220, height: 110, opacity: [0.8, 0.5, 1][index] }}
                onLoad={finishLoad}
                onLoadEnd={finishLoad}
              />
            </View>
            <Text>Swipe to change the time of day.</Text>
          </>
        )}
      </View>
    </YStack>
  )
}
