import { AnimatePresence } from '@thestralui/animate-presence'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Button, Paragraph, Square, View, XStack, YStack } from 'thestralui'

type Sample = {
  id: string
  prop: string
  labels: [string, string]
  draw: (on: boolean, id: string) => ReactElement
}
const samples: Sample[] = [
  {
    id: 'opacity-test',
    prop: 'opacity',
    labels: ['visible', 'faded'],
    draw: (on, id) => (
      <Square
        testID={id}
        size={60}
        bg="blue-600"
        transition="quick"
        opacity={on ? 0.2 : 1}
      />
    ),
  },
  {
    id: 'scale-test',
    prop: 'scale',
    labels: ['normal', 'scaled'],
    draw: (on, id) => (
      <Square
        testID={id}
        size={60}
        bg="green-600"
        transition="quick"
        scale={on ? 1.5 : 1}
      />
    ),
  },
  {
    id: 'translate-test',
    prop: 'translateY',
    labels: ['normal', 'moved'],
    draw: (on, id) => (
      <Square testID={id} size={60} bg="blue-600" transition="quick" y={on ? -30 : 0} />
    ),
  },
  {
    id: 'enter-exit-test',
    prop: 'opacity',
    labels: ['visible', 'hidden'],
    draw: (on, id) => (
      <AnimatePresence>
        {!on && (
          <Square
            key="presence"
            testID={id}
            size={60}
            bg="yellow-600"
            transition="bouncy"
            opacity="enter:0 exit:0"
            scale="enter:0.5 exit:0.5"
          />
        )}
      </AnimatePresence>
    ),
  },
  {
    id: 'color-test',
    prop: 'backgroundColor',
    labels: ['blue', 'red'],
    draw: (on, id) => (
      <Square testID={id} size={60} transition="quick" bg={on ? 'red-600' : 'blue-600'} />
    ),
  },
  {
    id: 'config-test',
    prop: 'width',
    labels: ['collapsed', 'expanded'],
    draw: (on, id) => (
      <View
        testID={id}
        height={40}
        width={on ? 150 : 60}
        bg="red-600"
        transition={{ spring: { stiffness: 40, damping: 15 }, preset: 'quick' }}
      />
    ),
  },
]

function readValue(css: CSSStyleDeclaration, property: string) {
  if (property === 'scale' || property === 'translateY') {
    const matrix = new DOMMatrixReadOnly(
      css.transform === 'none' ? undefined : css.transform
    )
    return property === 'scale'
      ? matrix.a * (css.scale === 'none' ? 1 : parseFloat(css.scale))
      : matrix.f + (parseFloat(css.translate.split(' ')[1]) || 0)
  }
  return property === 'backgroundColor'
    ? css.backgroundColor
    : css.getPropertyValue(property)
}

function FrameLog({ sample }: { sample: Sample }) {
  const [on, flip] = useState(false)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const id = sample.id + '-square'
  function record() {
    cancelAnimationFrame(frame.current)
    const end = performance.now() + 2000
    let last: string | number | undefined
    function measure() {
      const element = document.querySelector(`[data-testid="${id}"]`)
      if (element) {
        const value = readValue(getComputedStyle(element), sample.prop)
        if (value !== last) {
          console.log(
            `[ANIM_LOG] id:${sample.id} prop:${sample.prop} value:${value} time:${Date.now()}`
          )
          last = value
        }
      }
      if (performance.now() < end) frame.current = requestAnimationFrame(measure)
    }
    measure()
    flip((v) => !v)
  }
  return (
    <XStack gap="3" alignItems="center" minHeight={76}>
      <Button testID={sample.id + '-trigger'} onPress={record}>
        Record {sample.prop}
      </Button>
      {sample.draw(on, id)}
      <Paragraph testID={sample.id + '-state'}>{sample.labels[Number(on)]}</Paragraph>
    </XStack>
  )
}
export function AnimationValueLoggingCase() {
  return (
    <YStack padding="3" gap="3">
      {samples.map((sample) => (
        <FrameLog key={sample.id} sample={sample} />
      ))}
    </YStack>
  )
}
