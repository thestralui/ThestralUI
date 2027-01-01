import { useRef, useState } from 'react'
import { Button, Field, Form, Text } from 'thestralui'
import { CurrencyField, NumberField, type Decimal } from 'thestralui/number-field'

export const summary =
  'Enter a weight and an insured value. Review the exact decimals your form receives.'
export const variants =
  'Use fractionDigits for the smallest unit you accept. CurrencyField starts with the currency’s usual precision.'
export const accessibility =
  'Include the unit in the label. Each editor keeps its own error and receives focus if the submitted value is invalid.'

export default function Example() {
  const massError = useRef<string | null>(null)
  const amountError = useRef<string | null>(null)
  const [review, setReview] = useState('')
  return (
    <Form<{ mass: Decimal; amount: Decimal }>
      gap={14}
      validationMode="onBlur"
      onSubmit={({ mass, amount }) => setReview(`${mass} kg insured for INR ${amount}`)}
    >
      <Field name="mass" gap={6} validate={() => massError.current}>
        <Field.Label>Weight (kg)</Field.Label>
        <NumberField
          label="Weight (kg)"
          min="0"
          required
          defaultValue="1.250"
          onDraftErrorChange={(message) => {
            massError.current = message
          }}
        />
        <Field.Error />
      </Field>
      <Field name="amount" gap={6} validate={() => amountError.current}>
        <Field.Label>Insured value (INR)</Field.Label>
        <CurrencyField
          label="Insured value (INR)"
          locale="en-IN"
          currency="INR"
          min="0"
          required
          defaultValue="123456.70"
          onDraftErrorChange={(message) => {
            amountError.current = message
          }}
        />
        <Field.Error />
      </Field>
      <Form.Trigger asChild>
        <Button>Review shipment</Button>
      </Form.Trigger>
      {review && <Text>{review}</Text>}
    </Form>
  )
}
