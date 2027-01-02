import { useState } from 'react'
import { Field, isWeb } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'
import { CodeInputFixture } from '../families/CodeInputFixture'
import { DemoFrame } from '../families/DemoFrame'

export function CodeInputCase() {
  const [refused, setRefused] = useState(false)
  return (
    <DemoFrame gap={20} scrollTestID={isWeb ? undefined : 'editor-scroll'}>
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
      {!isWeb && (
        <>
          <Field gap={8} name="reserved" invalid={refused}>
            <Field.Label>Reserved code</Field.Label>
            <CodeInput
              testID="code-refused"
              native={false}
              label="Reserved code"
              value="42"
              onValueChange={() => setRefused(true)}
            />
            <Field.Error testID="code-not-saved">Code unchanged</Field.Error>
          </Field>
          <Field gap={8} name="expired" disabled>
            <Field.Label>Expired code</Field.Label>
            <CodeInput
              testID="code-disabled"
              native
              label="Expired code"
              defaultValue="08"
            />
          </Field>
        </>
      )}
    </DemoFrame>
  )
}
