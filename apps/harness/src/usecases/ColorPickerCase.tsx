import { Field, YStack } from 'thestralui'
import { ColorPicker } from 'thestralui/color-picker'
import { ColorPickerFixture } from '../families/ColorPickerFixture'

export function ColorPickerCase() {
  return (
    <YStack width="100%" maxWidth={480} gap={20} padding={16}>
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
    </YStack>
  )
}
