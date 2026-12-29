import {
  useConfiguration,
  type AnimationDriverWithAnimatedNumbers,
  type ThestralUIElement,
} from 'thestralui/styling'
import { useRef, useState } from 'react'
import { Button, Paragraph, View, YStack } from 'thestralui'

function MotionHost({
  driver,
  value,
}: {
  driver: AnimationDriverWithAnimatedNumbers
  value: ReturnType<AnimationDriverWithAnimatedNumbers['useAnimatedNumber']>
}) {
  const Host = driver.View ?? View
  const style = driver.useAnimatedNumberStyle(value, (x) => ({
    transform: [{ translateX: x }],
  }))
  return <Host data-testid="number-host" style={[{ width: 1, height: 1 }, style]} />
}

export function CSSAnimatedNumberCompletionCase() {
  const linkMotion =
    typeof location !== 'undefined' &&
    new URLSearchParams(location.search).has('linkMotionHost')
  const driver = useConfiguration().animationDriver as AnimationDriverWithAnimatedNumbers
  const value = driver.useAnimatedNumber(0)
  const hostRef = useRef<ThestralUIElement>(null!)
  const interpolated = useRef(false)
  const [results, publish] = useState<{ end: number; moving: boolean }[]>([])
  driver.useAnimatedNumberReaction({ value, hostRef }, (sample) => {
    if (sample > 0.5 && sample < 199.5) interpolated.current = true
  })
  function measure() {
    value.setValue(0, { type: 'direct' })
    interpolated.current = false
    // Motion sends the final number to its linked host immediately. The host's
    // own animation drives the intermediate frames and completion callback.
    const host = linkMotion ? document.querySelector('[data-testid="number-host"]') : null
    let frame = 0
    if (host) {
      const sample = () => {
        const x = new DOMMatrixReadOnly(getComputedStyle(host).transform).m41
        if (x > 0.5 && x < 199.5) interpolated.current = true
        else frame = requestAnimationFrame(sample)
      }
      frame = requestAnimationFrame(sample)
    }
    value.setValue(200, { type: 'timing', duration: 300 }, () => {
      if (frame) cancelAnimationFrame(frame)
      const result = { end: value.getValue(), moving: interpolated.current }
      publish((previous) => [...previous, result])
    })
  }
  const last = results.at(-1)
  return (
    <YStack ref={hostRef} padding="3" gap="2">
      {linkMotion && <MotionHost driver={driver} value={value} />}
      <Button testID="run-trigger" onPress={measure}>
        Measure completion
      </Button>
      <Paragraph data-testid="completion-count">{results.length}</Paragraph>
      <Paragraph data-testid="value-at-finish">{last?.end}</Paragraph>
      <Paragraph data-testid="saw-intermediate">{last && String(last.moving)}</Paragraph>
    </YStack>
  )
}
