import { useEffect, useState } from 'react'
import { Animated, View as NativeView } from '../components/fixtureHosts'
import { Button, XStack, YStack } from 'thestralui'

const Marker = Animated.createAnimatedComponent(NativeView)

export function RawAnimatedValueCase() {
  const [channels] = useState(() => ({
    alpha: new Animated.Value(0),
    height: new Animated.Value(50),
    zoom: new Animated.Value(0.5),
  }))
  const [shown, setShown] = useState(false)
  useEffect(
    () => () => Object.values(channels).forEach((value) => value.stopAnimation()),
    [channels]
  )
  function change(next: boolean) {
    setShown(next)
    const timing = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration: 300, useNativeDriver: false })
    Animated.parallel([
      timing(channels.alpha, next ? 1 : 0),
      timing(channels.zoom, next ? 1 : 0.5),
      timing(channels.height, next ? 0 : 50),
    ]).start()
  }
  const paint = channels.alpha.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgb(255, 0, 0)', 'rgb(0, 255, 0)'],
  })
  return (
    <YStack gap="3" padding="3">
      <XStack gap="2">
        <Button testID="animate-in-trigger" disabled={shown} onPress={() => change(true)}>
          Enter
        </Button>
        <Button
          testID="animate-out-trigger"
          disabled={!shown}
          onPress={() => change(false)}
        >
          Exit
        </Button>
      </XStack>
      <Marker
        testID="animated-box"
        style={[
          { width: 100, height: 100 },
          {
            opacity: channels.alpha,
            backgroundColor: paint,
            transform: [{ translateY: channels.height }, { scale: channels.zoom }],
          },
        ]}
      />
    </YStack>
  )
}
