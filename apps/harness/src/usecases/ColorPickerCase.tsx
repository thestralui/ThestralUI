import { isWeb, MessageProvider } from 'thestralui/styling'
import { Field } from 'thestralui'
import { ColorPicker } from 'thestralui/color-picker'
import { ColorPickerFixture } from '../families/ColorPickerFixture'
import { DemoFrame } from '../families/DemoFrame'

export function ColorPickerCase() {
  return (
    <DemoFrame scrollTestID={isWeb ? undefined : 'choice-scroll'} maxWidth={480} gap={20}>
      <ColorPickerFixture />
      <Field name="outline" gap={8}>
        <Field.Label>Outline</Field.Label>
        <ColorPicker
          native={false}
          label="Outline"
          testID="outline"
          defaultValue="#abc"
        />
      </Field>
      <Field name="paper" gap={8}>
        <Field.Label>Paper</Field.Label>
        <ColorPicker
          native={false}
          label="Paper"
          testID="paper"
          readOnly
          defaultValue="#ffffff"
        />
      </Field>
      <Field name="ink" gap={8} disabled>
        <Field.Label>Ink</Field.Label>
        <ColorPicker native={false} label="Ink" testID="ink" defaultValue="#000000" />
      </Field>
      <MessageProvider
        messages={{
          'color.hex': 'رمز اللون السداسي',
          'color.invalid': 'استخدم # متبوعًا بستة أرقام سداسية عشرية',
          'color.red': 'أحمر',
          'color.green': 'أخضر',
          'color.blue': 'أزرق',
          'kit.apply': 'تطبيق',
          'kit.close': 'إغلاق',
          'kit.cancel': 'إلغاء',
        }}
      >
        <Field name="background" direction="rtl" gap={8}>
          <Field.Label>الخلفية</Field.Label>
          <ColorPicker
            native={false}
            label="الخلفية"
            testID="background"
            direction="rtl"
            locale="ar-EG-u-nu-arab"
            defaultValue="#1f2d3c"
          />
        </Field>
      </MessageProvider>
    </DemoFrame>
  )
}
