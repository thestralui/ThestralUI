import { Button, Paragraph, Popover, styled, Theme, YStack } from 'thestralui'

const HintSurface = styled(Popover.Content, {
  opacity: '1 enter:0 exit:0',
  y: '0 enter:5px exit:5px',
  scale: '1 enter:0.9 exit:0.9',
  transition: {
    preset: 'quick',
    opacity: { preset: 'quick', spring: { overshootClamping: true } },
  },
})

export function CustomStyledAnimatedPopover() {
  return (
    <Theme name="red">
      <YStack padding="4">
        <Popover>
          <Popover.Trigger asChild>
            <Button testID="styled-popover-trigger">Open styled panel</Button>
          </Popover.Trigger>
          <Theme name="accent">
            <HintSurface testID="styled-popover-content">
              <Paragraph theme="red" color="color">
                Animated panel
              </Paragraph>
            </HintSurface>
          </Theme>
        </Popover>
      </YStack>
    </Theme>
  )
}
