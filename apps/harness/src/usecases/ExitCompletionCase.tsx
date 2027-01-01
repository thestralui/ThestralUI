import { AnimatePresence } from 'thestralui/unstyled'
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { Paragraph, Square, View, XStack, YStack, type ViewProps } from 'thestralui'
import { Button } from '../components/Button'

declare global {
  interface Window {
    __exitCompletionTimes: Record<string, number[]>
    __exitCompletionCounts: Record<string, number>
    __resetExitTracking: () => void
  }
}

type ExitProbe = {
  name: string
  // Times when the target re-enters and exits again. Give these targets a long
  // transition, so a stalled page cannot finish an exit before it is interrupted.
  interruption?: number[]
  repeatRender?: boolean
  siblings?: boolean
  target: (id: string) => ReactElement
}

// Motion produces one CSS transform per host. Give that property its full
// timing, and use separate hosts when translation and scale need different clocks.
const motionTransforms =
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('motionTransforms')

const probes: ExitProbe[] = [
  {
    name: '01-basic-exit',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="300ms"
      />
    ),
  },
  {
    name: '02-zero-duration',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        opacity="exit:0"
        testID={id}
        key={id}
        transition="0ms"
      />
    ),
  },
  {
    name: '03-short-duration',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.8"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="30ms"
      />
    ),
  },
  {
    name: '04-rapid-toggle',
    interruption: [50, 100],
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="2000ms"
      />
    ),
  },
  {
    name: '05-rerender-during-exit',
    repeatRender: true,
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        y="exit:20px"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="300ms"
      />
    ),
  },
  {
    name: '06-multiple-children',
    siblings: true,
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="200ms"
      />
    ),
  },
  {
    name: '07-long-animation',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        y="exit:30px"
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="500ms"
      />
    ),
  },
  {
    name: '08-interrupted',
    interruption: [100, 200],
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="2000ms"
      />
    ),
  },
  {
    name: '09-cancel-restart',
    interruption: [30, 60, 90, 120, 150, 180],
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        opacity="exit:0"
        scale="exit:0.5"
        testID={id}
        key={id}
        transition="2000ms"
      />
    ),
  },
  {
    name: '10-per-property',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition={
          motionTransforms
            ? { opacity: '100ms', duration: '500ms' }
            : { scale: '500ms', duration: '100ms' }
        }
      />
    ),
  },
  {
    name: '11-mixed-duration',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        y="exit:20px"
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition={{ opacity: '100ms', scale: '400ms', duration: '400ms' }}
      />
    ),
  },
  {
    name: '51-animateonly-exclusion',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition={{ properties: 'opacity', opacity: '100ms', duration: '500ms' }}
      />
    ),
  },
  {
    name: '53-transform-subkeys',
    target: (id) =>
      motionTransforms ? (
        <Square testID={id} key={id} size={36} y="exit:50px" transition="500ms">
          <Square bg="blue-600" size={36} scale="exit:0.5" transition="100ms" />
        </Square>
      ) : (
        <Square
          bg="blue-600"
          size={36}
          y="exit:50px"
          scale="exit:0.5"
          testID={id}
          key={id}
          transition={{ y: '500ms', scale: '100ms', duration: '100ms' }}
        />
      ),
  },
  {
    name: '55-zero-animatable',
    target: (id) => (
      <Square
        bg="blue-600"
        size={36}
        scale="exit:0.5"
        opacity="exit:0"
        testID={id}
        key={id}
        transition="none"
      />
    ),
  },
  {
    name: '56-keyword-width',
    target: (id) => (
      <View
        bg="blue-600"
        height={36}
        y="exit:-10"
        opacity="exit:0"
        width={'max-content' as ViewProps['width']}
        testID={id}
        key={id}
        transition="quick"
      >
        <Paragraph color="white">Intrinsic width</Paragraph>
      </View>
    ),
  },
]

function ExitTrial({ probe }: { probe: ExitProbe }) {
  const [present, setPresent] = useState(true)
  const [revision, refresh] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const start = useRef(0)
  const prefix = `exit-${probe.name.slice(0, 2)}`
  const complete = useCallback(() => {
    window.__exitCompletionCounts[probe.name] =
      (window.__exitCompletionCounts[probe.name] ?? 0) + 1
    ;(window.__exitCompletionTimes[probe.name] ??= []).push(
      performance.now() - start.current
    )
  }, [probe.name])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  function toggle() {
    timers.current.forEach(clearTimeout)
    if (!present) {
      setPresent(true)
      return
    }
    start.current = performance.now()
    window.__exitCompletionTimes[probe.name] = []
    window.__exitCompletionCounts[probe.name] = 0
    setPresent(false)
    if (probe.repeatRender) {
      timers.current = [50, 100, 150].map((delay) =>
        setTimeout(() => refresh((n) => n + 1), delay)
      )
    } else {
      // Each timer models an independent input. Commit it before the next
      // overdue timer runs so an interruption always reaches the driver.
      timers.current = (probe.interruption ?? []).map((delay, index) =>
        setTimeout(() => flushSync(() => setPresent(index % 2 === 0)), delay)
      )
    }
  }
  return (
    <XStack minHeight={60} gap="3" alignItems="center">
      <Button testID={`${prefix}-trigger`} onPress={toggle}>
        {probe.name.slice(3).replaceAll('-', ' ')}
      </Button>
      <AnimatePresence onExitComplete={complete}>
        {present &&
          (probe.siblings
            ? [1, 2, 3].map((n) => probe.target(`${prefix}-target-${n}`))
            : probe.target(`${prefix}-target`))}
      </AnimatePresence>
      <Paragraph testID={`${prefix}-status`}>{present ? 'visible' : 'hidden'}</Paragraph>
      {probe.repeatRender && <Paragraph>{revision}</Paragraph>}
    </XStack>
  )
}

export function ExitCompletionCase() {
  useEffect(() => {
    window.__resetExitTracking = () => {
      window.__exitCompletionCounts = {}
      window.__exitCompletionTimes = {}
    }
    window.__resetExitTracking()
  }, [])
  return (
    <YStack gap="2" padding="2">
      {probes.map((probe) => (
        <ExitTrial key={probe.name} probe={probe} />
      ))}
    </YStack>
  )
}
