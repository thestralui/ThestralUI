import { Button, Text, Tooltip, TooltipGroup, YStack } from 'thestralui'

export function TooltipFixture() {
  return (
    <TooltipGroup delay={{ open: 100, close: 150 }}>
      <YStack gap="2" items="center">
        {(['top-end', 'bottom-start'] as const).map((placement) => (
          <Tooltip key={placement} placement={placement}>
            <Tooltip.Trigger asChild>
              <Button>{placement} target</Button>
            </Tooltip.Trigger>
            <Tooltip.Content>
              <Tooltip.Arrow />
              <Text>{placement === 'top-end' ? 'Top end' : 'Bottom start'}</Text>
            </Tooltip.Content>
          </Tooltip>
        ))}
      </YStack>
    </TooltipGroup>
  )
}
