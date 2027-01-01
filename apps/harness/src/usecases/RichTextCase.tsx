import { RichTextViewer } from 'thestralui/rich-text/viewer'
import { DisplayFrame } from '../families/DisplayFrame'
import { RichTextFixture } from '../families/RichTextFixture'

export function RichTextCase() {
  return (
    <DisplayFrame testID="rich-scroll" maxWidth={520} gap={20}>
      <RichTextFixture />
      <RichTextViewer
        label="ملاحظات"
        testID="rich-rtl"
        direction="rtl"
        locale="ar-EG"
        value="<h2>التسليم</h2><p>راجع <i>التقرير</i> قبل الساعة ٣.</p>"
      />
    </DisplayFrame>
  )
}
