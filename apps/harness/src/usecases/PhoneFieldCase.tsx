import { Field } from 'thestralui'
import { PhoneField } from 'thestralui/phone-field'
import { PhoneFieldFixture } from '../families/PhoneFieldFixture'
import { DemoFrame } from '../families/DemoFrame'

export function PhoneFieldCase() {
  return (
    <DemoFrame gap={16}>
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
    </DemoFrame>
  )
}
