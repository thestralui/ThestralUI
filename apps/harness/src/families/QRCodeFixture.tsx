import { Text, YStack } from 'thestralui'
import { QRCode } from 'thestralui/qr-code'

export function QRCodeFixture() {
  return (
    <YStack gap={20} width="100%">
      <QRCode
        native={false}
        testID="qr-drawn"
        label="Gallery admission"
        value="  أرض ०१  "
        alternative={<Text>Ticket B42</Text>}
      />
      <QRCode
        native
        testID="qr-system"
        label="تذكرة الدخول"
        locale="ar-EG"
        direction="rtl"
        value="  أرض ०१  "
        alternative="التذكرة ٤٢"
      />
    </YStack>
  )
}
