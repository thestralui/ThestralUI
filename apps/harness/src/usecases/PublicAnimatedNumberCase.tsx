import { useRef } from 'react'
import {
  Button,
  View,
  YStack,
  useAnimatedNumber,
  useAnimatedNumberStyle,
  useConfiguration,
} from 'thestralui'

export function PublicAnimatedNumberCase() {
  const { animationDriver } = useConfiguration()
  const numberView =
    animationDriver && 'NumberView' in animationDriver
      ? animationDriver.NumberView
      : undefined
  const Host = (numberView ?? animationDriver?.View ?? View) as typeof View
  const position = useAnimatedNumber(0)
  const destination = useRef(0)
  const displacement = useAnimatedNumberStyle(position, (distance: number) => {
    'worklet'
    return { transform: [{ translateX: distance }] }
  })
  return (
    <YStack padding="4" gap="3" alignItems="flex-start">
      <Button
        testID="animated-number-trigger"
        onPress={() => {
          destination.current = 200 - destination.current
          position.setValue(destination.current, {
            type: 'spring',
            stiffness: 90,
            damping: 20,
          })
        }}
      >
        Move marker
      </Button>
      <Host
        testID="animated-number-box"
        data-testid="animated-number-box"
        disableClassName
        transition="slow"
        style={[{ width: 48, height: 48, backgroundColor: 'royalblue' }, displacement]}
      />
    </YStack>
  )
}
