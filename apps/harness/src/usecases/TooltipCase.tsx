import { Button, Paragraph, Tooltip, TooltipSimple, YStack } from 'thestralui'

export function TooltipCase() {
  return (
    <YStack gap="3" padding="3">
      <Tooltip restMs={0} delay={0} focus={{ enabled: true }}>
        <YStack display="contents" testID="focus-tooltip-trigger">
          <Tooltip.Trigger asChild>
            <Button>Keyboard hint</Button>
          </Tooltip.Trigger>
        </YStack>
        <Tooltip.Content>
          <Paragraph testID="focus-tooltip-content">Focused control</Paragraph>
        </Tooltip.Content>
      </Tooltip>
      <TooltipSimple label="Simple hover hint">
        <Button>Simple hover hint</Button>
      </TooltipSimple>
      <Tooltip placement="bottom">
        <Tooltip.Trigger asChild>
          <Button>Animated hint</Button>
        </Tooltip.Trigger>
        <Tooltip.Content
          transition="bouncy"
          y="enter:-4px exit:-4px"
          scale="enter:0.96 exit:0.96"
          opacity="enter:0 exit:0"
        >
          <Tooltip.Arrow />
          <Paragraph>Placement sample</Paragraph>
        </Tooltip.Content>
      </Tooltip>
    </YStack>
  )
}
