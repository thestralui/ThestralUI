import {
  Button,
  Paragraph,
  styled,
  Theme,
  Tooltip,
  withStaticProperties,
  YStack,
} from 'thestralui'

const Hint = withStaticProperties(
  styled(Tooltip, {
    placement: 'top',
    delay: 0,
    restMs: 0,
    allowFlip: true,
    stayInFrame: { mainAxis: true },
  }),
  {
    Trigger: Tooltip.Trigger,
    Bubble: styled(Tooltip.Content, {
      bg: 'color-1',
      padding: '2',
      rounded: '2',
      opacity: '1 enter:0 exit:0',
      y: '0 enter:5px exit:5px',
      scale: '1 enter:0.9 exit:0.9',
      transition: {
        preset: 'quick',
        opacity: { preset: 'quick', spring: { overshootClamping: true } },
      },
    }),
  }
)

export function CustomStyledAnimatedTooltip() {
  return (
    <Theme name="red">
      <YStack padding="4">
        <Hint>
          <Hint.Trigger asChild>
            <Button testID="styled-tooltip-trigger">Show styled hint</Button>
          </Hint.Trigger>
          <Theme name="accent">
            <Hint.Bubble testID="styled-tooltip-content">
              <Paragraph theme="red" color="color">
                Animated hint
              </Paragraph>
            </Hint.Bubble>
          </Theme>
        </Hint>
      </YStack>
    </Theme>
  )
}
