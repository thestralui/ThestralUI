import { Check } from '@thestralui/local-icons'
import { Checkbox, styled, Theme, View, withStaticProperties, YStack } from 'thestralui'

const CheckFrame = withStaticProperties(
  styled(Checkbox, {
    theme: 'green',
    backgroundColor: 'background',
    width: 24,
    height: 24,
  }),
  {
    Mark: () => (
      <Checkbox.Indicator>
        <Check />
      </Checkbox.Indicator>
    ),
  }
)

export function StyledCheckboxTheme() {
  return (
    <YStack gap="2">
      {[false, true].map((checked) => {
        const label = checked ? 'checked' : 'unchecked'
        return (
          <CheckFrame
            key={label}
            aria-label={label}
            testID={label}
            theme="green"
            defaultChecked={checked}
          >
            <CheckFrame.Mark />
          </CheckFrame>
        )
      })}
      <Theme name="brand">
        <View testID="brand-reference" width={24} height={24} bg="background" />
      </Theme>
    </YStack>
  )
}
