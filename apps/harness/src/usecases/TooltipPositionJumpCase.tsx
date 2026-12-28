import { useState } from 'react'
import { Paragraph, Tooltip, TooltipGroup, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const labels = {
  left: 'Select the previous workspace',
  middle: 'Inspect the active workspace',
  right: 'Advance to the following workspace',
}
const scope = 'promo-tooltip'
export function TooltipPositionJumpCase() {
  const [current, choose] = useState<keyof typeof labels | null>(null)
  return (
    <YStack flex={1} items="center" justify="center" p="4" bg="background">
      <TooltipGroup delay={{ open: 0, close: 150 }}>
        <Tooltip scope={scope} offset={12} placement="bottom">
          <XStack gap="3" mt="4">
            {(['left', 'middle', 'right'] as const).map((position) => (
              <Tooltip.Trigger
                scope={scope}
                key={position}
                asChild
                onMouseEnter={() => choose(position)}
              >
                <Button data-testid={`tooltip-trigger-${position}`}>
                  {position.toUpperCase()}
                </Button>
              </Tooltip.Trigger>
            ))}
          </XStack>
          <Tooltip.Content
            animatePosition
            data-testid="tooltip-jump-content"
            transition="quick"
            px={10}
            py="1"
            bg="background"
            rounded="4"
            boxShadow="0 4px 12px shadow-color"
            opacity="enter:0 exit:0"
            y="enter:-4px exit:-4px"
          >
            <Tooltip.Arrow />
            <Paragraph size="3">{current && labels[current]}</Paragraph>
          </Tooltip.Content>
        </Tooltip>
      </TooltipGroup>
    </YStack>
  )
}
