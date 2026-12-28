import { AnimatePresence } from '@thestralui/animate-presence'
import {
  useConfiguration,
  type AnimationDriverWithAnimatedNumbers,
  type ThestralUIElement,
} from '@thestralui/core'
import { useLayoutEffect, useRef, useState } from 'react'
import { Button, Paragraph, Square, YStack } from 'thestralui'

type Signal = ReturnType<AnimationDriverWithAnimatedNumbers['useAnimatedNumber']>
const toOpacity = (opacity: number) => ({ opacity })

function Consumer({
  signal,
  driver,
}: {
  signal: Signal
  driver: AnimationDriverWithAnimatedNumbers
}) {
  const renders = useRef(0)
  const style = driver.useAnimatedNumberStyle(signal, toOpacity)
  const label = useRef<HTMLOutputElement>(null)
  useLayoutEffect(() => {
    if (label.current)
      label.current.textContent =
        Number(style.opacity).toFixed(3) + ':' + String(++renders.current)
  })
  return <output ref={label} data-testid="css-linked-value" />
}

function SignalLifecycle() {
  const driver = useConfiguration().animationDriver as AnimationDriverWithAnimatedNumbers
  const signal = driver.useAnimatedNumber(0)
  const style = driver.useAnimatedNumberStyle(signal, toOpacity)
  const hostRef = useRef<ThestralUIElement>(null!)
  const renders = useRef(0)
  const trace = useRef<number[]>([])
  const [samples, finish] = useState<string>()
  const counter = useRef<HTMLOutputElement>(null)
  useLayoutEffect(() => {
    if (counter.current) counter.current.textContent = String(++renders.current)
  })
  driver.useAnimatedNumberReaction({ value: signal, hostRef }, (n) =>
    trace.current.push(n)
  )
  return (
    <YStack ref={hostRef} gap="2">
      <Button
        testID="css-number-trigger"
        onPress={() => {
          trace.current = []
          finish(undefined)
          signal.setValue(1, { duration: 300, type: 'timing' }, () =>
            finish(trace.current.join(','))
          )
        }}
      >
        Record linked opacity
      </Button>
      <Paragraph testID="css-host-value">{Number(style.opacity)}</Paragraph>
      <output ref={counter} data-testid="css-host-renders" />
      <Consumer signal={signal} driver={driver} />
      <Paragraph testID="css-number-finished">{String(samples !== undefined)}</Paragraph>
      <Paragraph testID="css-number-samples">{samples}</Paragraph>
    </YStack>
  )
}

export function CSSAnimationLifecycleCase() {
  const [present, setPresent] = useState(true)
  const [elapsed, measure] = useState<number>()
  const started = useRef(0)
  function close() {
    const node = document.querySelector('[data-testid="css-waapi-exit-target"]')
    node?.animate({ filter: ['blur(0px)', 'blur(2px)'] }, { duration: 100 })
    started.current = performance.now()
    setPresent(false)
  }
  return (
    <YStack padding="3" gap="4">
      <SignalLifecycle />
      <Button testID="css-waapi-exit-trigger" onPress={close}>
        Exit while a browser animation runs
      </Button>
      <AnimatePresence
        onExitComplete={() => measure(Math.round(performance.now() - started.current))}
      >
        {present && (
          <Square
            testID="css-waapi-exit-target"
            key="blur"
            size={48}
            bg="blue-600"
            transition="slow"
            opacity="1 exit:1"
          />
        )}
      </AnimatePresence>
      <Paragraph testID="css-waapi-exit-elapsed">{elapsed}</Paragraph>
    </YStack>
  )
}
