import { type ReactNode, useState } from 'react'
import { Popover, SizableText, XStack, YStack } from 'thestralui'

const motion = { duration: '200ms', properties: 'opacity, transform' } as const
function HoverPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Popover.Content
      id={id}
      disableFocusScope
      transition={motion}
      opacity="enter:0 exit:0"
      y="enter:-4px exit:-4px"
      bg="color-4"
      px="4"
      py="3"
    >
      {children}
    </Popover.Content>
  )
}

export function PopoverHoverableDisableClickCase() {
  const [visible, setVisible] = useState(false)
  const [events, setEvents] = useState<string[]>([])
  function record(message: string) {
    setEvents((previous) => [...previous.slice(-9), message])
  }
  function handleChange(next: boolean) {
    record('onOpenChange: ' + next)
    setVisible(next)
  }
  function dismissOnPress() {
    if (!visible) return
    record('onPressIn: dismissing')
    setVisible(false)
  }
  return (
    <YStack p="10" items="center" gap="4">
      <SizableText>Compare hover and press handling</SizableText>
      <Popover
        hoverable={{ delay: 0 }}
        placement="bottom"
        offset={8}
        open={visible}
        onOpenChange={handleChange}
      >
        <Popover.Trigger asChild disablePressTrigger onPressIn={dismissOnPress}>
          <XStack
            className="fixture-control"
            render="button"
            id="disableclick-trigger"
            px="4"
            py="2"
            bg="color-3"
            cursor="pointer"
          >
            <SizableText>Press to dismiss</SizableText>
          </XStack>
        </Popover.Trigger>
        <HoverPanel id="disableclick-content">
          <SizableText>Controlled hover surface</SizableText>
        </HoverPanel>
      </Popover>
      <Popover hoverable={{ delay: 0 }} placement="bottom" offset={8}>
        <Popover.Trigger asChild>
          <XStack
            className="fixture-control"
            render="button"
            id="withclick-trigger"
            px="4"
            py="2"
            bg="color-3"
            cursor="pointer"
          >
            <SizableText>Default pointer handling</SizableText>
          </XStack>
        </Popover.Trigger>
        <HoverPanel id="withclick-content">
          <SizableText>Default hover surface</SizableText>
        </HoverPanel>
      </Popover>
      <YStack id="open-state-log" gap="1">
        {events.map((event, index) => (
          <SizableText key={index} size="2">
            {event}
          </SizableText>
        ))}
      </YStack>
    </YStack>
  )
}
