import { useState } from 'react'
import { SizableText, Tooltip, TooltipGroup, XStack, YStack } from 'thestralui'

const choices = [
  ['a', 'First', 'Select the previous workspace'],
  ['b', 'Second', 'Inspect the active workspace'],
  ['c', 'Third', 'Advance to the following workspace'],
] as const
const scope = 'multi-tip'
export function TooltipMultiTriggerCase() {
  const [caption, setCaption] = useState('')
  return (
    <YStack p="4" paddingTop={120}>
      <TooltipGroup delay={{ open: 0, close: 150 }}>
        <Tooltip scope={scope} offset={20} placement="bottom">
          <XStack id="tip-triggers" gap="6">
            {choices.map(([id, short, label]) => (
              <Tooltip.Trigger
                key={id}
                asChild="except-style"
                scope={scope}
                onMouseEnter={() => setCaption(label)}
              >
                <XStack
                  id={`tip-trigger-${id}`}
                  px="6"
                  py="3"
                  rounded="4"
                  cursor="pointer"
                  bg="color-3 hover:color-4"
                >
                  <SizableText>{short}</SizableText>
                </XStack>
              </Tooltip.Trigger>
            ))}
          </XStack>
          <Tooltip.Content
            id="tip-content"
            scope={scope}
            animatePosition
            transition="medium"
            opacity="enter:0 exit:0"
            y="enter:-4px exit:-4px"
          >
            <Tooltip.Arrow scope={scope} id="tip-arrow" />
            {caption && (
              <SizableText size="3" id="tip-label">
                {caption}
              </SizableText>
            )}
          </Tooltip.Content>
        </Tooltip>
      </TooltipGroup>
    </YStack>
  )
}
