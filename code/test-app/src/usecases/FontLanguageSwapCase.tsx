import { useState } from 'react'
import { Button, FontLanguage, Text, YStack } from 'thestralui'

export function FontLanguageSwapCase() {
  const [face, chooseFace] = useState<'ja' | undefined>()
  return (
    <YStack padding="4" gap="3">
      <Text testID="default-face" fontFamily="body" lineHeight="3" fontSize="3">
        Default metrics
      </Text>
      <FontLanguage body="ja">
        <Text testID="ja-face" fontFamily="body" lineHeight="3" fontSize="3">
          日本語
        </Text>
        <FontLanguage body="default">
          <Text testID="reset-face" fontFamily="body" lineHeight="3" fontSize="3">
            Reset
          </Text>
          <FontLanguage body="ja">
            <Text testID="nested-ja-face" fontFamily="body" lineHeight="3" fontSize="3">
              日本語
            </Text>
          </FontLanguage>
        </FontLanguage>
      </FontLanguage>
      <Button
        testID="toggle-language"
        onPress={() => chooseFace((current) => (current === 'ja' ? undefined : 'ja'))}
      >
        Switch font face
      </Button>
      <FontLanguage body={face}>
        <Text testID="swapped-face" fontFamily="body" lineHeight="3" fontSize="3">
          Live metrics
        </Text>
      </FontLanguage>
    </YStack>
  )
}
