import { useState } from 'react'
import { Button, Field, Form, Text } from 'thestralui'
import { PhoneField } from 'thestralui/phone-field'

export function PhoneFieldFixture() {
  const [mobile, setMobile] = useState('')
  const [result, setResult] = useState('')
  return (
    <Form<{ mobile: string; office: string }>
      gap={16}
      onSubmit={({ mobile, office }) => setResult(`${mobile} · ${office}`)}
    >
      <Field name="mobile" gap={6}>
        <Field.Label>Mobile number</Field.Label>
        <PhoneField
          testID="phone-mobile"
          native={false}
          label="Mobile number"
          countryLabel="Mobile country or region"
          defaultCountry="IN"
          placeholder="Mobile number"
          required
          value={mobile}
          onValueChange={setMobile}
        />
        <Field.Description testID="phone-value">
          {mobile || 'Enter a local number or paste an international number.'}
        </Field.Description>
        <Field.Error />
      </Field>
      <Field name="office" gap={6}>
        <Field.Label>Office number</Field.Label>
        <PhoneField
          testID="phone-backup"
          native
          label="Office number"
          countryLabel="Office country or region"
          defaultCountry="GB"
          defaultValue="+442079460958"
        />
      </Field>
      <Form.Trigger asChild>
        <Button testID="phone-submit">Save numbers</Button>
      </Form.Trigger>
      <Text testID="phone-result">{result || 'No numbers saved'}</Text>
    </Form>
  )
}
