import { useState } from 'react'
import { Field } from 'thestralui'
import { PhoneField } from 'thestralui/phone-field'

export const summary =
  'Edit an Indian mobile number, change the country or paste a number starting with +. Watch the international value update.'
export const variants =
  'Use defaultCountry for local entry. An international number can select a different country.'
export const accessibility =
  'Give the country picker and number editor distinct labels. The digits stay in dialling order in right-to-left layouts.'

export default function Example() {
  const [mobile, setMobile] = useState('+919876543210')
  return (
    <Field name="mobile" gap={8} style={{ width: '100%', maxWidth: 380, minWidth: 0 }}>
      <Field.Label>Mobile number</Field.Label>
      <PhoneField
        label="Mobile number"
        countryLabel="Mobile country or region"
        defaultCountry="IN"
        value={mobile}
        onValueChange={setMobile}
        placeholder="Enter a number"
      />
      <Field.Description>
        {mobile
          ? `International value ${mobile}`
          : 'Enter a local or international number.'}
      </Field.Description>
    </Field>
  )
}
