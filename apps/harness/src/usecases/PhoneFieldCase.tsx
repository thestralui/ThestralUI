import { useState } from 'react'
import { Field } from 'thestralui'
import { PhoneField } from 'thestralui/phone-field'
import { isWeb } from 'thestralui/styling'
import { PhoneFieldFixture } from '../families/PhoneFieldFixture'
import { DemoFrame } from '../families/DemoFrame'

export function PhoneFieldCase() {
  const [refused, setRefused] = useState(false)
  return (
    <DemoFrame
      gap={16}
      scrollTestID={isWeb ? undefined : 'editor-scroll'}
      automaticallyAdjustKeyboardInsets
    >
      <PhoneFieldFixture />
      <Field name="contact" gap={6} direction="rtl">
        <Field.Label>رقم الهاتف</Field.Label>
        <PhoneField
          testID="phone-rtl"
          native={false}
          label="رقم الهاتف"
          countryLabel="البلد أو المنطقة"
          locale="ar-EG-u-nu-arab"
          direction="rtl"
          defaultCountry="EG"
          defaultValue="+201001234567"
        />
      </Field>
      <Field name="support" disabled gap={6}>
        <Field.Label>Support number</Field.Label>
        <PhoneField
          testID="phone-disabled"
          native
          label="Support number"
          countryLabel="Support country or region"
          defaultCountry="US"
          defaultValue="+12025550123"
        />
      </Field>
      {!isWeb && (
        <Field name="verified" invalid={refused} gap={6}>
          <Field.Label>Verified number</Field.Label>
          <PhoneField
            testID="phone-verified"
            native
            label="Verified number"
            countryLabel="Verified country or region"
            value="+12025550172"
            onValueChange={() => setRefused(true)}
          />
          <Field.Error testID="phone-refused">Verify the new number first.</Field.Error>
        </Field>
      )}
    </DemoFrame>
  )
}
