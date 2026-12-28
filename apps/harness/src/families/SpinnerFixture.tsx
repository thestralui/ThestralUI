import { Spinner, XStack } from 'thestralui'

export function SpinnerFixture() {
  return (
    <XStack gap="3">
      <Spinner aria-label="Small indicator" size="small" />
      <Spinner aria-label="Large indicator" size="large" />
    </XStack>
  )
}
