import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { Button, Dialog, Paragraph, XStack, YStack } from 'thestralui'

type PresenceSample = { open: boolean; elapsed: number; frames: number }
declare global {
  interface Window {
    __dialogPresenceEvents: Record<string, PresenceSample[]>
    __dialogPresenceUserEvents: Record<string, number>
  }
}

const axes: Record<string, [string, string]> = {
  perspective: ['600px', '400px'],
  rotateX: ['0deg', '20deg'],
  rotateY: ['0deg', '30deg'],
  rotateZ: ['0deg', '15deg'],
  skewX: ['0deg', '10deg'],
  skewY: ['0deg', '5deg'],
  translateZ: ['0px', '40px'],
}

function motion(query: URLSearchParams): ComponentProps<typeof Dialog.Content> {
  const name = query.get('transformCase') ?? ''
  const explicit = Boolean(name) || query.has('explicitEnter')
  const fade = explicit ? '1 enter:0 exit:0' : 'enter:0 exit:0'
  if (name === 'family')
    return {
      opacity: fade,
      x: '0px exit:40px',
      y: '0px exit:20px',
      scale: '1 exit:0.8',
      rotate: '0deg exit:45deg',
    }
  if (name === 'composition')
    return {
      opacity: fade,
      transition: 'none exit:1000ms',
      transform: { default: 'rotate(30deg) scale(1)', exit: 'scale(0.7)' },
    }
  const range = axes[name]
  if (range)
    return {
      opacity: fade,
      transform: { default: `${name}(${range[0]})`, exit: `${name}(${range[1]})` },
    }
  return {
    opacity: fade,
    y: explicit ? '0px enter:-20px exit:20px' : 'enter:-20px exit:20px',
    scale: explicit ? '1 enter:0.96 exit:0.96' : 'enter:0.96 exit:0.96',
  }
}

function PresenceTrial({ mode }: { mode: 'portal' | 'inline' | 'nonmodal' }) {
  const [open, setOpen] = useState(false)
  const [completions, setCompletions] = useState(0)
  const clock = useRef({ started: 0, frames: 0, request: 0 })
  useEffect(() => () => cancelAnimationFrame(clock.current.request), [])

  function change(next: boolean) {
    const timer = clock.current
    cancelAnimationFrame(timer.request)
    timer.started = performance.now()
    timer.frames = 0
    function frame() {
      timer.frames += 1
      timer.request = requestAnimationFrame(frame)
    }
    timer.request = requestAnimationFrame(frame)
    setOpen(next)
  }

  function record({ open: completed }: { open: boolean }) {
    const timer = clock.current
    cancelAnimationFrame(timer.request)
    const history = (window.__dialogPresenceEvents[mode] ??= [])
    history.push({
      open: completed,
      elapsed: performance.now() - timer.started,
      frames: timer.frames,
    })
    setCompletions(history.length)
  }

  const search = new URLSearchParams(
    typeof location === 'undefined' ? '' : location.search
  )
  const surface = (
    <>
      <Dialog.Overlay
        key="scrim"
        testID={`${mode}-overlay`}
        data-testid={`${mode}-overlay`}
        opacity="0.4 enter:0 exit:0"
        transition="1000ms"
      />
      <Dialog.Content
        key="surface"
        width={320}
        padding="4"
        gap="3"
        testID={`${mode}-content`}
        data-testid={`${mode}-content`}
        transition="1000ms"
        {...motion(search)}
        onTransition={(event) => {
          if (event.phase === 'end' && event.cause === 'enter') {
            window.__dialogPresenceUserEvents[mode] =
              (window.__dialogPresenceUserEvents[mode] ?? 0) + 1
          }
        }}
      >
        <Dialog.Title>{mode} presence</Dialog.Title>
        <Dialog.Description>
          Time and frames are measured at the driver callback.
        </Dialog.Description>
        <Paragraph testID={`${mode}-event-count`}>{completions}</Paragraph>
        <Button testID={`${mode}-close`} onPress={() => change(false)}>
          Finish trial
        </Button>
      </Dialog.Content>
    </>
  )
  return (
    <YStack gap="2">
      <Dialog
        modal={mode !== 'nonmodal'}
        open={open}
        onOpenChange={change}
        onAnimationComplete={record}
      >
        <Dialog.Trigger asChild>
          <Button testID={`${mode}-open`}>Start {mode}</Button>
        </Dialog.Trigger>
        {mode === 'portal' ? <Dialog.Portal>{surface}</Dialog.Portal> : surface}
      </Dialog>
      <Paragraph testID={`${mode}-state`}>{open ? 'open' : 'closed'}</Paragraph>
    </YStack>
  )
}

export function DialogPresenceCompletionCase() {
  if (typeof window !== 'undefined') {
    window.__dialogPresenceEvents ??= {}
    window.__dialogPresenceUserEvents ??= {}
  }
  return (
    <XStack flexWrap="wrap" gap="4" padding="4">
      {(['portal', 'inline', 'nonmodal'] as const).map((mode) => (
        <PresenceTrial key={mode} mode={mode} />
      ))}
    </XStack>
  )
}
