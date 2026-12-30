import {
  useConfiguration,
  type AnimationDriverWithAnimatedNumbers,
} from 'thestralui/styling'
import { useRef } from 'react'
import { Button, Paragraph, View, YStack } from 'thestralui'

const markers = Array.from({ length: 100 }, (_, index) => index)

export function MotionLinkedBenchmarkCase() {
  const driver = useConfiguration().animationDriver as AnimationDriverWithAnimatedNumbers
  const Host = driver.View ?? View
  const channel = driver.useAnimatedNumber(0)
  const motion = driver.useAnimatedNumberStyle(channel, (x) => ({
    transform: [{ translateX: x }],
  }))
  const runs = useRef(0)
  const label = useRef<HTMLElement>(null)
  function start() {
    performance.clearMarks('thestralui-motion-style-split')
    const began = performance.now()
    channel.setValue(
      runs.current % 2 === 0 ? 120 : 0,
      { duration: 300, type: 'timing' },
      () => {
        performance.measure('motion-linked-100', { start: began, end: performance.now() })
        if (label.current) label.current.textContent = String(++runs.current)
      }
    )
  }
  return (
    <YStack gap="2" padding="3">
      <Button testID="motion-linked-trigger" onPress={start}>
        Move 100 linked markers
      </Button>
      <Paragraph ref={label as React.Ref<never>} testID="motion-linked-run">
        0
      </Paragraph>
      <YStack gap={1}>
        {markers.map((index) => (
          <Host
            key={index}
            data-testid={index === 0 ? 'motion-linked-first' : undefined}
            debug="profile"
            style={[{ width: 4, height: 2, backgroundColor: 'blue' }, motion]}
          />
        ))}
      </YStack>
    </YStack>
  )
}
