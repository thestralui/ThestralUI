import { Kbd } from '@thestralui/private-ui/kbd'
import { Text, Theme, XStack, YStack } from 'thestralui'

export function KbdFixture() {
  return (
    <YStack gap="3">
      <XStack gap="3" items="center">
        <Text>Open command menu</Text>
        <Kbd
          testID="kbd-apple"
          keys={['Mod', 'Shift', 'P']}
          platform="apple"
          size="large"
        />
      </XStack>
      <Theme name="green">
        <XStack direction="rtl" gap="3" items="center">
          <Text>فتح قائمة الأوامر</Text>
          <Kbd testID="kbd-pc" keys={['Mod', 'Shift', 'P']} platform="pc" />
        </XStack>
      </Theme>
      <XStack gap="3" items="center">
        <Text>Close command menu</Text>
        <Kbd testID="kbd-literal" size="small">
          Esc
        </Kbd>
      </XStack>
    </YStack>
  )
}
