import { Square, Theme, XStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

export function ColorTokenFallback() {
  return (
    <Theme name="light_ColorTokenTest">
      <XStack gap="2">
        <Square id={TEST_IDS.colorTokenFallbackThemeValue} size={48} bg="customRed" />
        <Square id={TEST_IDS.colorTokenFallbackTokenValue} size={48} bg="customBlue" />
      </XStack>
    </Theme>
  )
}
