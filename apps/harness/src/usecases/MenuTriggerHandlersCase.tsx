import { useState } from 'react'
import { Button, Menu, Paragraph, YStack } from 'thestralui'

const inputs = [
  {
    id: 'keydown',
    handler: 'onKeyDown',
    label: 'Keyboard event',
  },
  {
    id: 'legacy',
    handler: 'onKeydown',
    label: 'Legacy keyboard event',
  },
  {
    id: 'press',
    handler: 'onPointerDown',
    label: 'Pointer event',
  },
] as const

function CountedTrigger({
  id,
  handler,
  label,
  increment,
}: (typeof inputs)[number] & { increment: () => void }) {
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger asChild {...{ [handler]: increment }}>
        <Button testID={`${id}-trigger`}>{label}</Button>
      </Menu.Trigger>
      <Menu.Portal zIndex={100}>
        <Menu.Content testID={`${id}-content`} minWidth={200} p="2" borderWidth={1}>
          <Menu.Item testID={`${id}-item-1`} textValue="Apply" px={8} py={6}>
            <Menu.ItemTitle>Apply</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

export function MenuTriggerHandlersCase() {
  const [calls, setCalls] = useState({ keydown: 0, legacy: 0, press: 0 })
  return (
    <YStack gap="4" p="4">
      <Paragraph testID="keydown-count">{calls.keydown}</Paragraph>
      <Paragraph testID="legacy-keydown-count">{calls.legacy}</Paragraph>
      <Paragraph testID="press-count">{calls.press}</Paragraph>
      {inputs.map((input) => (
        <CountedTrigger
          key={input.id}
          {...input}
          increment={() =>
            setCalls((previous) => ({ ...previous, [input.id]: previous[input.id] + 1 }))
          }
        />
      ))}
    </YStack>
  )
}
