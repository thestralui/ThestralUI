import { Button, styled, Theme, YStack } from 'thestralui'

const StyledButton = styled(Button, {
  scale: 'press:0.5',
  variants: {
    destructive: { true: { backgroundColor: 'press:red' } },
    confirm: { true: { backgroundColor: 'press:green', scale: 'press:1.2' } },
  } as const,
})
const InheritedAction = styled(StyledButton, { displayName: 'InheritedAction' })
const StyledButtonVariantTheme = styled(Button, {
  variants: { elevated: { true: { backgroundColor: 'background' } } } as const,
  scale: 'press:0.5',
})

function VariantPrecedence() {
  return (
    <>
      <StyledButton id="variant-merge">No variant</StyledButton>
      <StyledButton id="variant-merge-red" destructive>
        Destructive only
      </StyledButton>
      <StyledButton id="variant-merge-green-red" confirm destructive>
        Confirmation before destructive
      </StyledButton>
      <StyledButton id="variant-merge-green" destructive confirm>
        Destructive before confirmation
      </StyledButton>
    </>
  )
}

export function StyledButtonVariantPseudoMerge() {
  return (
    <>
      <VariantPrecedence />
      <InheritedAction id="double-styled" destructive>
        Derived action
      </InheritedAction>
      <StyledButton id="test" destructive>
        Discard record
      </StyledButton>
      <StyledButton id="animated" transition="quick" destructive>
        Discard with transition
      </StyledButton>
      <Theme name="light">
        <YStack theme="green">
          <StyledButtonVariantTheme id="variant-theme" elevated>
            Scoped action
          </StyledButtonVariantTheme>
        </YStack>
      </Theme>
    </>
  )
}
