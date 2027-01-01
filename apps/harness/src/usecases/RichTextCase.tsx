import { ScrollView, YStack } from 'thestralui'
import { RichTextViewer } from 'thestralui/rich-text/viewer'
import { RichTextFixture } from '../families/RichTextFixture'

export function RichTextCase() {
  return (
    <ScrollView
      testID="rich-scroll"
      keyboardShouldPersistTaps="handled"
      width="100%"
      flex={1}
    >
      <YStack width="100%" maxWidth={520} gap={20} padding={16}>
        <RichTextFixture />
        <RichTextViewer
          label="ملاحظات"
          testID="rich-rtl"
          direction="rtl"
          locale="ar-EG"
          value="<h2>التسليم</h2><p>راجع <i>التقرير</i> قبل الساعة ٣.</p>"
        />
      </YStack>
    </ScrollView>
  )
}
