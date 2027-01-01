import { Field, YStack } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'
import { CodeInputFixture } from '../families/CodeInputFixture'

export function CodeInputCase() {
  return (
    <YStack width="100%" maxWidth={440} gap={20} padding={16}>
      <CodeInputFixture />
      <Field gap={8} name="pin">
        <Field.Label>Private PIN</Field.Label>
        <CodeInput
          testID="code-masked"
          label="Private PIN"
          masked
          length={4}
          defaultValue="01"
        />
      </Field>
      <Field gap={8} testID="code-rtl-field" name="arabic" direction="rtl">
        <Field.Label>رمز التحقق</Field.Label>
        <CodeInput
          testID="code-rtl"
          label="رمز التحقق"
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          defaultValue="0198"
        />
      </Field>
    </YStack>
  )
}
