import { memo, useState } from 'react'
import { Paragraph, Popover, Text, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { useRenderCount } from '../components/useRenderCount'

const scope = 'shared-counted-triggers'
const CountedControl = memo(function CountedControl({ number }: { number: number }) {
  const id = 'isolated-trigger-' + number
  const outputId = id + '-render-count'
  const count = useRenderCount()
  return (
    <View>
      <Popover.Trigger asChild scope={scope}>
        <Button testID={id}>Target {number}</Button>
      </Popover.Trigger>
      <Text id={outputId} testID={outputId}>
        renders: {count}
      </Text>
    </View>
  )
})
export function PopoverTriggerIsolationCase() {
  const [open, change] = useState(false)
  return (
    <YStack gap="6" p="4" flex={1} bg="background">
      <Text>Trigger render counts</Text>
      <Popover scope={scope} open={open} onOpenChange={change}>
        <XStack gap="4" justify="center">
          {[1, 2, 3].map((number) => (
            <CountedControl key={number} number={number} />
          ))}
        </XStack>
        <Popover.Content
          scope={scope}
          testID="isolated-popover-content"
          y="enter:-10px exit:-10px"
          opacity="enter:0 exit:0"
          p="4"
        >
          <Popover.Arrow scope={scope} />
          <Paragraph>Active target details</Paragraph>
          <Popover.Close scope={scope} asChild>
            <Button testID="isolated-close" size="sm">
              Dismiss
            </Button>
          </Popover.Close>
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
