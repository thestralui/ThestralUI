import { type ReactNode, useState } from 'react'
import { Button, Paragraph, Popover, YStack } from 'thestralui'

function Relation({
  trigger,
  children,
  id,
  keepMounted,
  open,
  change,
}: {
  trigger: ReactNode
  children: ReactNode
  id?: string
  keepMounted?: boolean
  open?: boolean
  change?: (open: boolean) => void
}) {
  return (
    <Popover
      {...(open === undefined ? {} : { open, onOpenChange: change })}
      keepChildrenMounted={keepMounted}
    >
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Content {...(id === undefined ? {} : { id })}>{children}</Popover.Content>
    </Popover>
  )
}

export function PopoverAriaControlsCase() {
  const [open, change] = useState(false)
  return (
    <YStack p="4" gap="5">
      <Relation trigger={<Button id="generated-trigger">Generated target</Button>}>
        <Paragraph>generated content</Paragraph>
        <Popover.Close asChild>
          <Button id="generated-close">Dismiss target</Button>
        </Popover.Close>
      </Relation>
      <Relation
        open={open}
        change={change}
        trigger={<Button id="controlled-trigger">Controlled target</Button>}
      >
        <Paragraph>controlled content</Paragraph>
      </Relation>
      <Button
        id="controlled-external-toggle"
        onPress={() => change((current) => !current)}
      >
        Change controlled target
      </Button>
      <Relation
        keepMounted
        trigger={<Button id="forcemount-trigger">Persistent target</Button>}
      >
        <Paragraph>force mounted content</Paragraph>
      </Relation>
      <Relation
        id="explicit-content-id"
        trigger={<Button id="explicit-trigger">Named target</Button>}
      >
        <Paragraph>explicit content</Paragraph>
      </Relation>
    </YStack>
  )
}
