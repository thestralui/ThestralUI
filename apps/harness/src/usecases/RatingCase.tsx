import { Field } from 'thestralui'
import { Rating } from 'thestralui/rating'
import { MessageProvider } from 'thestralui/styling'
import { RatingFixture } from '../families/RatingFixture'
import { DemoFrame } from '../families/DemoFrame'

export function RatingCase() {
  return (
    <DemoFrame gap={16}>
      <RatingFixture />
      <MessageProvider
        messages={{
          'rating.score': '{value} من {max}',
          'rating.empty': 'بلا تقييم',
          'rating.clear': 'مسح التقييم',
        }}
      >
        <Field name="quality" gap={4} direction="rtl">
          <Field.Label>الجودة</Field.Label>
          <Rating
            testID="rating-rtl"
            label="الجودة"
            direction="rtl"
            locale="ar-EG-u-nu-arab"
            native={false}
            step={0.5}
            defaultValue={2.5}
          />
        </Field>
      </MessageProvider>
    </DemoFrame>
  )
}
