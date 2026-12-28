import { Button, Paragraph, Tooltip, TooltipGroup, XStack, YStack } from 'thestralui'

function Hint({ id, grouped }: { id: string; grouped?: boolean }) {
  return (
    <Tooltip
      placement="bottom"
      groupId={grouped ? id : undefined}
      delay={grouped ? undefined : 1000}
      restMs={0}
    >
      <Tooltip.Trigger asChild>
        <Button testID={`tooltip-trigger-${id}`}>{`Target ${id}`}</Button>
      </Tooltip.Trigger>
      <Tooltip.Content
        testID={`tooltip-content-${id}`}
        y="enter:-10px exit:-10px"
        opacity="enter:0 exit:0"
      >
        <Tooltip.Arrow />
        <Paragraph>{`Hint ${id}`}</Paragraph>
      </Tooltip.Content>
    </Tooltip>
  )
}

export function TooltipGroupCase() {
  return (
    <YStack gap="6" padding="4">
      <TooltipGroup timeoutMs={500} delay={{ open: 1000, close: 200 }}>
        <XStack gap="3">
          {['1', '2', '3'].map((id) => (
            <Hint key={id} id={id} grouped />
          ))}
        </XStack>
      </TooltipGroup>
      <XStack gap="3">
        {['standalone-a', 'standalone-b'].map((id) => (
          <Hint key={id} id={id} />
        ))}
      </XStack>
    </YStack>
  )
}
