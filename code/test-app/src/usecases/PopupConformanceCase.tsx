import { useRef, useState, type ComponentProps } from 'react'
import { Button, Dialog, Input, Popover, Text, YStack } from 'thestralui'

type ContentEvents = Pick<
  ComponentProps<typeof Dialog.Content>,
  'onFocusOutside' | 'onPointerDownOutside' | 'onEscapeKeyDown' | 'onInteractOutside'
>
type Interaction = Parameters<NonNullable<ContentEvents[keyof ContentEvents]>>[0]
type PopupKind = 'dialog' | 'popover'
const cancelModes = {
  escape: 'escape-key',
  pointer: 'outside-press',
  focus: 'focus-out',
  interact: 'interact-all',
} as const

function EventSample({ kind }: { kind: PopupKind }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('')
  const [events, log] = useState<string[]>([])
  const specific = useRef<Interaction | null>(null)
  const id = (part: string) => `${kind}-${part}`
  const record = (source: keyof typeof cancelModes) => (details: Interaction) => {
    if (mode === (source === 'interact' ? 'interact-all' : details.reason))
      details.cancel()
    if (source === 'focus' || source === 'pointer') specific.current = details
    const same = source !== 'interact' || details === specific.current
    const entry = [
      source,
      details.reason,
      details.event ? 'event' : 'none',
      details.isCanceled,
      same,
    ].join(':')
    log((previous) => [...previous, entry])
  }
  const listeners: ContentEvents = {
    onFocusOutside: record('focus'),
    onPointerDownOutside: record('pointer'),
    onEscapeKeyDown: record('escape'),
    onInteractOutside: record('interact'),
  }
  const launch = <Button data-testid={id('trigger')}>Open {kind}</Button>
  const fields = (
    <YStack data-testid={id('content')} p="4">
      <Input autoFocus aria-label={`${kind} input`} data-testid={id('input')} />
    </YStack>
  )
  return (
    <YStack gap="2">
      {Object.entries(cancelModes).map(([action, reason]) => (
        <Button
          key={action}
          data-testid={id(`cancel-${action}`)}
          onPress={() => setMode(reason)}
        >
          Cancel {action}
        </Button>
      ))}
      <Button data-testid={id('outside')}>Focus outside {kind}</Button>
      <Text data-testid={id('outside-plain')}>Press outside {kind}</Text>
      <Text data-testid={id('last-event')}>{events.join('|') || 'idle'}</Text>
      {kind === 'dialog' ? (
        <Dialog modal={false} open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>{launch}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content {...listeners}>{fields}</Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>{launch}</Popover.Trigger>
          <Popover.Content {...listeners} trapFocus={false}>
            {fields}
          </Popover.Content>
        </Popover>
      )}
    </YStack>
  )
}

export function PopupConformanceCase() {
  return (
    <YStack gap="6" p="4">
      <EventSample kind="dialog" />
      <EventSample kind="popover" />
    </YStack>
  )
}
