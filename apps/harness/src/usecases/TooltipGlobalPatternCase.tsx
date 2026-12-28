import { useState } from 'react'
import { Button, Paragraph, Tooltip, TooltipGroup, XStack, YStack } from 'thestralui'

export function TooltipGlobalPatternCase() {
  const [label, setLabel] = useState('')
  return (
    <TooltipGroup delay={{ open: 0, close: 150 }}>
      <Tooltip placement="bottom" scope="corners" offset={12}>
        <YStack
          testID="corner-layout"
          padding="4"
          justify="space-between"
          minHeight={600}
          minWidth={800}
        >
          {(['Top', 'Bottom'] as const).map((row) => (
            <XStack key={row} justify="space-between">
              {(['Left', 'Right'] as const).map((column) => {
                const name = `${row} ${column}`
                const key = (row[0] + column[0]).toLowerCase()
                return (
                  <Tooltip.Trigger
                    key={key}
                    scope="corners"
                    asChild
                    onMouseEnter={() => setLabel(name)}
                  >
                    <Button testID={`trigger-${key}`}>{name}</Button>
                  </Tooltip.Trigger>
                )
              })}
            </XStack>
          ))}
        </YStack>
        <Tooltip.Content
          testID="global-tip-content"
          animatePosition
          transition="200ms"
          bg="background"
          px={10}
          py="1"
          rounded="4"
          y="enter:-4px exit:-4px"
          opacity="enter:0 exit:0"
        >
          <Tooltip.Arrow />
          <Paragraph size="3">{label}</Paragraph>
        </Tooltip.Content>
      </Tooltip>
    </TooltipGroup>
  )
}
