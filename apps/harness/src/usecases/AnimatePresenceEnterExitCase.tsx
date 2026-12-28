import { AnimatePresence } from '@thestralui/animate-presence'
import { useEffect, useRef, useState } from 'react'
import { Circle, Paragraph, Popover, Square, Text, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

declare global {
  interface Window {
    __enterExitFrames: Record<string, number[]>
    __enterExitReady: Record<string, boolean>
  }
}

function CounterBadge({ id }: { id: '02' | '03' }) {
  const [count, setCount] = useState(0)
  const prefix = `enter-exit-${id}`
  return (
    <XStack gap="3" alignItems="center">
      <Button testID={`${prefix}-increment`} onPress={() => setCount((n) => n + 1)}>
        Add item
      </Button>
      <Button testID={`${prefix}-clear`} onPress={() => setCount(0)}>
        Clear items
      </Button>
      <AnimatePresence initial={id === '03' ? false : undefined}>
        {count > 0 && (
          <Circle
            key="count"
            testID={`${prefix}-target`}
            size={38}
            bg="blue-600"
            opacity="enter:0 exit:0"
            y="enter:-3px exit:-3px"
            transition="medium"
          >
            <Text color="white">{count}</Text>
          </Circle>
        )}
      </AnimatePresence>
    </XStack>
  )
}

function useExitFrames(id: '04' | '05') {
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return () => {
    window.__enterExitReady ??= {}
    window.__enterExitFrames ??= {}
    window.__enterExitReady[id] = false
    const scales: number[] = [],
      offsets: number[] = []
    window.__enterExitFrames[`${id}-scale`] = scales
    window.__enterExitFrames[`${id}-translate`] = offsets
    const target = document.querySelector(`[data-testid="enter-exit-${id}-target"]`)
    const until = performance.now() + 1000
    function sample() {
      if (!target?.isConnected || performance.now() >= until) {
        window.__enterExitReady[id] = true
        return
      }
      const { transform, scale, translate } = getComputedStyle(target)
      const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
      scales.push(matrix.a * (scale === 'none' ? 1 : parseFloat(scale)))
      offsets.push(matrix.f + (parseFloat(translate.split(' ')[1]) || 0))
      frame.current = requestAnimationFrame(sample)
    }
    cancelAnimationFrame(frame.current)
    sample()
  }
}

const geometry = { preset: 'medium', properties: 'transform, opacity' } as const

function PositionedExit() {
  const [open, setOpen] = useState(false)
  const record = useExitFrames('05')
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (open && !next) record()
        setOpen(next)
      }}
    >
      <Popover.Trigger asChild>
        <Button testID="enter-exit-05-trigger">Positioned sample</Button>
      </Popover.Trigger>
      <Popover.Content
        animatePosition
        testID="enter-exit-05-target"
        transition={geometry}
        scale="enter:0.95 exit:0.95"
        y="enter:-8px exit:4px"
        opacity="1 exit:0"
        padding="3"
        bg="blue-600"
      >
        <Paragraph color="white">Anchored surface</Paragraph>
      </Popover.Content>
    </Popover>
  )
}

export function AnimatePresenceEnterExitCase() {
  const [fading, setFading] = useState(false)
  const [moving, setMoving] = useState(true)
  const record = useExitFrames('04')
  return (
    <YStack gap="3" padding="3" alignItems="flex-start">
      <XStack gap="3" alignItems="center" minHeight={58}>
        <Button testID="enter-exit-01-trigger" onPress={() => setFading((v) => !v)}>
          Toggle fade
        </Button>
        <AnimatePresence>
          {fading && (
            <Square
              key="fade"
              size={42}
              bg="blue-600"
              testID="enter-exit-01-target"
              opacity="enter:0 exit:0"
              transition="medium"
            />
          )}
        </AnimatePresence>
      </XStack>
      <CounterBadge id="02" />
      <CounterBadge id="03" />
      <XStack gap="3" minHeight={64} alignItems="center">
        <Button
          testID="enter-exit-04-trigger"
          onPress={() => {
            if (moving) record()
            setMoving((v) => !v)
          }}
        >
          Toggle shifted sample
        </Button>
        <AnimatePresence>
          {moving && (
            <Square
              key="shift"
              testID="enter-exit-04-target"
              size={44}
              bg="blue-600"
              y="enter:-8px exit:4px"
              scale="enter:0.95 exit:0.95"
              opacity="1 exit:0"
              transition={geometry}
            />
          )}
        </AnimatePresence>
      </XStack>
      <PositionedExit />
    </YStack>
  )
}
