import { Input, styled, YStack } from 'thestralui'

const FocusInput = styled(Input, {
  borderWidth: '2px hover:5px focus:0px',
  borderColor: 'red hover:green focus:blue',
  outlineColor: 'transparent hover:transparent focus:transparent',
})

export function StyledOverridePsuedo() {
  return (
    <YStack gap="2">
      <Input
        aria-label="Standard border"
        testID="default-input"
        placeholder="default input"
      />
      <FocusInput
        aria-label="Focus border"
        testID="focus-input"
        placeholder="transparent border 0px"
      />
    </YStack>
  )
}
