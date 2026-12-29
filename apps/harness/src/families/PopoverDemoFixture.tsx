import {
  Popover,
  PopoverTrigger,
  PopoverAnchor,
  PopoverContent,
  PopoverArrow,
  PopoverClose,
  PopoverContext,
  PopoverTriggerContext,
  PopoverContextProvider,
  PopoverZIndexContext,
} from '@thestralui/ui/components/overlays/popover/index'
import {
  Popover as UiPopover,
  PopoverTrigger as UiPopoverTrigger,
  PopoverAnchor as UiPopoverAnchor,
  PopoverContent as UiPopoverContent,
  PopoverArrow as UiPopoverArrow,
  PopoverClose as UiPopoverClose,
  PopoverContext as UiPopoverContext,
  PopoverTriggerContext as UiPopoverTriggerContext,
  PopoverContextProvider as UiPopoverContextProvider,
  PopoverZIndexContext as UiPopoverZIndexContext,
} from 'thestralui/unstyled'
import {
  Popover as BundlePopover,
  PopoverTrigger as BundlePopoverTrigger,
  PopoverAnchor as BundlePopoverAnchor,
  PopoverContent as BundlePopoverContent,
  PopoverArrow as BundlePopoverArrow,
  PopoverClose as BundlePopoverClose,
  PopoverContext as BundlePopoverContext,
  PopoverTriggerContext as BundlePopoverTriggerContext,
  PopoverContextProvider as BundlePopoverContextProvider,
  PopoverZIndexContext as BundlePopoverZIndexContext,
} from 'thestralui'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: Popover,
    Trigger: PopoverTrigger,
    Anchor: PopoverAnchor,
    Content: PopoverContent,
    Arrow: PopoverArrow,
    Close: PopoverClose,
    Context: PopoverContext,
    TriggerContext: PopoverTriggerContext,
    Provider: PopoverContextProvider,
    ZIndex: PopoverZIndexContext,
  },
  {
    label: 'UI',
    Root: UiPopover,
    Trigger: UiPopoverTrigger,
    Anchor: UiPopoverAnchor,
    Content: UiPopoverContent,
    Arrow: UiPopoverArrow,
    Close: UiPopoverClose,
    Context: UiPopoverContext,
    TriggerContext: UiPopoverTriggerContext,
    Provider: UiPopoverContextProvider,
    ZIndex: UiPopoverZIndexContext,
  },
  {
    label: 'Bundle',
    Root: BundlePopover,
    Trigger: BundlePopoverTrigger,
    Anchor: BundlePopoverAnchor,
    Content: BundlePopoverContent,
    Arrow: BundlePopoverArrow,
    Close: BundlePopoverClose,
    Context: BundlePopoverContext,
    TriggerContext: BundlePopoverTriggerContext,
    Provider: BundlePopoverContextProvider,
    ZIndex: BundlePopoverZIndexContext,
  },
]

type Parts = (typeof variants)[number]

export function PopoverDemoFixture() {
  return (
    <DemoVariants title="Change a task priority" variants={variants}>
      {(parts) => <PriorityPicker {...parts} />}
    </DemoVariants>
  )
}

function PriorityPicker(parts: Parts) {
  const { Root, Anchor: PositionAnchor, Trigger, Content, Arrow, ZIndex } = parts
  const [priority, setPriority] = useState('Normal priority')
  return (
    <YStack gap="3">
      <ZIndex.Provider value={100_100}>
        <Root placement="bottom">
          <PositionAnchor>
            <Text>Send agenda</Text>
            <Text>{priority}</Text>
          </PositionAnchor>
          <Trigger asChild>
            <Button>Set priority</Button>
          </Trigger>
          <Content backgroundColor="background" p="3" gap="2" borderRadius="4">
            <Arrow backgroundColor="background" />
            <PriorityActions {...parts} choose={setPriority} />
          </Content>
        </Root>
      </ZIndex.Provider>
    </YStack>
  )
}

// The action list has its own scope. Forward dismissal to the trigger
// that opened this particular task.
function PriorityActions({
  Context,
  TriggerContext,
  Provider,
  Close,
  choose,
}: Parts & {
  choose: (priority: string) => void
}) {
  const task = Context.useStyledContext()
  const trigger = TriggerContext.useStyledContext()
  return (
    <Provider
      scope="priority"
      open={task.open}
      triggerRef={trigger.triggerRef}
      onOpenToggle={trigger.onOpenToggle}
      onOpenChange={(open) => task.onOpenChange(open, 'press')}
    >
      {['High priority', 'Normal priority', 'Low priority'].map((priority) => (
        <Close scope="priority" key={priority} asChild onPress={() => choose(priority)}>
          <Button>{priority}</Button>
        </Close>
      ))}
    </Provider>
  )
}
