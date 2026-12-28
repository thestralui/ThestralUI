import { useState } from 'react'
import { Button, Paragraph, Tooltip, XStack, YStack } from 'thestralui'

const commands = [
  'Back',
  'Reload page',
  'Forward',
  'Toggle appearance',
  'Clear console output',
  'Fullscreen',
  'Device',
  'Pane controls',
]
export function TooltipToolbarRowCase() {
  const [index, setIndex] = useState<number | null>(null)
  return (
    <YStack minWidth={700} minHeight={400} padding="8">
      <Tooltip
        scope="toolbar"
        placement="bottom"
        offset={16}
        restMs={0}
        open={index !== null}
        allowFlip
        stayInFrame={{ padding: 14 }}
      >
        <XStack gap="1" mt="10" self="center">
          {commands.map((name, slot) => (
            <Tooltip.Trigger key={name} scope="toolbar" asChild="except-style">
              <Button
                width={26}
                height={26}
                p={0}
                testID={`icon-${slot}`}
                aria-label={`${slot} ${name}`}
                bg="color-4 hover:color-6"
                onMouseEnter={() => setIndex(slot)}
                onMouseLeave={() =>
                  setIndex((current) => (current === slot ? null : current))
                }
              >
                {slot}
              </Button>
            </Tooltip.Trigger>
          ))}
        </XStack>
        <Tooltip.Content
          testID="toolbar-tip-content"
          animatePosition
          pointerEvents="none"
          opacity="1 enter:0 exit:0"
          x="0 enter:0 exit:0"
          y="0 enter:-3px exit:-3px"
          scale={1}
          py="1-5"
          px="2"
          rounded="2"
          bg="color-2"
          borderWidth={0}
          transition={{
            enter: 'quickest',
            exit: '0ms',
            preset: 'quickest',
            properties: 'transform, opacity, width, height',
          }}
        >
          <Tooltip.Arrow size={6} bg="color-2" />
          <Paragraph size="2" fontWeight="600">
            {index === null ? '' : commands[index]}
          </Paragraph>
        </Tooltip.Content>
      </Tooltip>
    </YStack>
  )
}
