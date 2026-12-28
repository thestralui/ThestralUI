import { useRef, useState } from 'react'
import { Paragraph, Sheet, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

type TimingSample = { id: string; preset?: 'quick' | 'lazy' | 'slow'; duration?: number }
const samples: TimingSample[] = [
  { id: 'animation-quick', preset: 'quick' },
  { id: 'animation-lazy', preset: 'lazy' },
  { id: 'animation-slow', preset: 'slow' },
  { id: 'transitionConfig-only', duration: 100 },
  { id: 'transitionConfig-slow', duration: 1000 },
  { id: 'animation-plus-config', preset: 'quick', duration: 1000 },
]

function TimingPanel({ id, preset, duration }: TimingSample) {
  const [open, setOpen] = useState(false)
  const [elapsed, setElapsed] = useState<number | null>(null)
  const openedAt = useRef<number | null>(null)
  const timing =
    duration === undefined ? undefined : { type: 'timing' as const, duration }
  const label =
    duration === undefined
      ? `${preset} preset`
      : `${duration}ms timing${preset ? ' with ' + preset : ''}`
  return (
    <XStack gap="2" items="center" flexWrap="wrap">
      <Button
        testID={`${id}-trigger`}
        onPress={() => {
          openedAt.current = performance.now()
          setOpen(true)
        }}
      >
        {label}
      </Button>
      {elapsed !== null && <Paragraph testID={`${id}-duration`}>{elapsed}ms</Paragraph>}
      <Sheet
        modal
        open={open}
        onOpenChange={setOpen}
        transition={preset}
        transitionConfig={timing}
        dismissOnSnapToBottom
        snapPoints={[40]}
      >
        <Sheet.Overlay transition={preset} opacity="0.5 enter:0 exit:0" />
        <Sheet.Container
          testID={`${id}-frame`}
          padding="4"
          onLayout={() => {
            if (open && openedAt.current !== null) {
              setElapsed(Math.round(performance.now() - openedAt.current))
              openedAt.current = null
            }
          }}
        >
          <Sheet.Background bg="background" />
          <YStack gap="3">
            <Paragraph testID={`${id}-label`}>{label}</Paragraph>
            <Paragraph>Timing input: {duration ?? preset}</Paragraph>
            <Button testID={`${id}-close`} onPress={() => setOpen(false)}>
              Dismiss sample
            </Button>
          </YStack>
        </Sheet.Container>
      </Sheet>
    </XStack>
  )
}

export function SheetAnimationCase() {
  return (
    <YStack padding="4" gap="3" flex={1}>
      {samples.map((sample) => (
        <TimingPanel key={sample.id} {...sample} />
      ))}
    </YStack>
  )
}
