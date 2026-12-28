import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  measure,
  runOnJS,
  useAnimatedRef,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated'
import { Accordion, Button, Paragraph, Square, View, YStack, isWeb } from 'thestralui'
import { ChevronDown } from '@thestralui/local-icons'
import { View as NativeView } from '../components/fixtureHosts'

function useHeightTrace(windowMs: number) {
  const ref = useAnimatedRef<any>()
  const sequence = useRef(0)
  const [label, publish] = useState('idle')
  const active = useSharedValue(0)
  const heights = useSharedValue<number[]>([])
  const began = useSharedValue(-1)
  useFrameCallback(
    useCallback(
      ({ timestamp }) => {
        'worklet'
        if (isWeb || !active.get()) return
        const bounds = measure(ref)
        if (!bounds) return
        const samples = heights.get()
        const baseline = samples[0] ?? bounds.height
        heights.set([...samples, bounds.height])
        if (began.get() < 0 && Math.abs(bounds.height - baseline) > 0.25)
          began.set(timestamp)
        if (began.get() >= 0 && timestamp - began.get() >= windowMs) {
          const generation = active.get()
          active.set(0)
          runOnJS(publish)(generation + ':' + heights.get().join(','))
        }
      },
      [active, began, heights, ref, windowMs]
    )
  )
  function begin() {
    if (isWeb) return
    const next = ++sequence.current
    publish('recording:' + next)
    heights.set([])
    began.set(-1)
    active.set(next)
  }
  return { ref, begin, label }
}

export function AccordionDefaultOpenCase() {
  const [large, resize] = useState(false)
  const [keys, setKeys] = useState(true)
  const [layout, advance] = useState(0)
  const first = useHeightTrace(750),
    second = useHeightTrace(1500)
  useLayoutEffect(() => {
    if (layout === 1) queueMicrotask(() => advance(2))
  }, [layout])
  return (
    <YStack padding="4" testID="accordion-default-root">
      <Accordion width={224} overflow="hidden" type="multiple" defaultValue={['first']}>
        {[first, second].map((trace, i) => {
          const suffix = i === 0 ? '' : '2'
          const item = i === 0 ? 'first' : 'second'
          const heightId = 'def-height' + suffix
          const panel = (
            <Accordion.HeightAnimator
              ref={trace.ref}
              id={heightId}
              testID={isWeb ? heightId : undefined}
              transition={isWeb ? '300ms' : '5000ms'}
            >
              <Accordion.Content
                id={'def-content' + suffix}
                testID={'def-content' + suffix}
                borderWidth={1}
                borderTopWidth={0}
                borderColor="border-color"
              >
                {i === 0 ? (
                  <View onLayout={() => advance((n) => (n === 0 ? 1 : n))}>
                    <Paragraph testID="def-content-text">
                      The first panel starts open. Its text wraps inside the narrow column
                      on first layout.
                    </Paragraph>
                  </View>
                ) : (
                  <>
                    <Paragraph testID="def-content2-text">
                      {large
                        ? 'Expanding this panel adds another paragraph of text, forcing the measured height to grow. Closing it and reversing direction should preserve the current position.'
                        : 'Second item content.'}
                    </Paragraph>
                    <Button
                      id="grow-content"
                      testID="grow-content"
                      size="xs"
                      onPress={() => resize((v) => !v)}
                    >
                      Resize content
                    </Button>
                  </>
                )}
              </Accordion.Content>
            </Accordion.HeightAnimator>
          )
          return (
            <Accordion.Item key={item} value={item}>
              <Accordion.Trigger
                id={'def-trigger' + suffix}
                testID={'def-trigger' + suffix}
                onPressIn={trace.begin}
                flexDirection="row"
                justifyContent="space-between"
                borderWidth={1}
                borderColor="border-color"
              >
                {({ open }: { open: boolean }) => (
                  <>
                    <Paragraph>
                      {i === 0 ? 'Open by default' : 'Closed by default'}
                    </Paragraph>
                    <Square
                      transparent
                      rotate={open ? '180deg' : '0deg'}
                      transition="quick"
                    >
                      <ChevronDown size="1" color="color" />
                    </Square>
                  </>
                )}
              </Accordion.Trigger>
              {/* Fabric removes the animator at display:none. Its unpadded parent
                  keeps the same layout height measurable through the final zero. */}
              {isWeb ? panel : <NativeView testID={heightId}>{panel}</NativeView>}
            </Accordion.Item>
          )
        })}
      </Accordion>
      <Paragraph id="after-accordion-marker" testID="after-accordion-marker">
        After accordion
      </Paragraph>
      {!isWeb &&
        [
          ['default-close-frame-samples', first.label],
          ['second-frame-samples', second.label],
        ].map(([id, label]) => (
          <View
            key={id}
            testID={id}
            accessibilityLabel={label}
            position="absolute"
            width={1}
            height={1}
            pointerEvents="none"
          />
        ))}
      <View
        id="animated-key-probe"
        testID="animated-key-probe"
        width={20}
        height={keys ? 40 : undefined}
        x={keys ? 40 : undefined}
        bg="background-hover"
        transition="300ms"
      />
      <Button
        id="toggle-key-probe"
        testID="toggle-key-probe"
        onPress={() => setKeys((v) => !v)}
      >
        Toggle animated keys
      </Button>
    </YStack>
  )
}
