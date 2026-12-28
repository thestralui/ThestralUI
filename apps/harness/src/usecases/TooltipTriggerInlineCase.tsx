import { Paragraph, Text, Tooltip, XStack, YStack } from 'thestralui'

export function TooltipTriggerInlineCase() {
  return (
    <YStack padding="4" gap="3">
      <Paragraph>
        Before{' '}
        <Tooltip>
          <Tooltip.Trigger display="inline" testID="inline-tooltip-trigger">
            <Text
              color="color"
              textDecorationLine="underline"
              testID="inline-tooltip-text"
            >
              inline target
            </Text>
          </Tooltip.Trigger>
          <Tooltip.Content>
            <Paragraph testID="inline-tooltip-content">Inline hint</Paragraph>
          </Tooltip.Content>
        </Tooltip>{' '}
        after.
      </Paragraph>
      <XStack gap="2">
        {[1, 2, 3].map((number) => (
          <Tooltip key={number}>
            <Tooltip.Trigger display="inline" testID={`inline-word-${number}`}>
              <Text>{`Word ${number}`}</Text>
            </Tooltip.Trigger>
            <Tooltip.Content>
              <Paragraph>{`Hint ${number}`}</Paragraph>
            </Tooltip.Content>
          </Tooltip>
        ))}
      </XStack>
    </YStack>
  )
}
