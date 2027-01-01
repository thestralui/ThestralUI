import { useRef, useState } from 'react'
import { Button, Field, Form, Text } from 'thestralui'
import { CurrencyField, NumberField, type Decimal } from 'thestralui/number-field'

export function NumberFieldFixture() {
  const massError = useRef<string | null>(null)
  const amountError = useRef<string | null>(null)
  const [result, setResult] = useState('')
  return (
    <Form<{ mass: Decimal; amount: Decimal }>
      gap={16}
      onSubmit={({ mass, amount }) => setResult(`${mass} kg · INR ${amount}`)}
    >
      <Field name="mass" gap={6} validate={() => massError.current}>
        <Field.Label>Mass adjustment (kg)</Field.Label>
        <NumberField
          testID="number-mass"
          native={false}
          label="Mass adjustment (kg)"
          locale="de-DE"
          placeholder="0,00"
          required
          onDraftErrorChange={(error) => {
            massError.current = error
          }}
        />
        <Field.Error />
      </Field>
      <Field name="amount" gap={6} validate={() => amountError.current}>
        <Field.Label>Amount (INR)</Field.Label>
        <CurrencyField
          testID="number-amount"
          native
          label="Amount (INR)"
          locale="en-IN"
          currency="INR"
          defaultValue="123456.70"
          required
          onDraftErrorChange={(error) => {
            amountError.current = error
          }}
        />
        <Field.Error />
      </Field>
      <Form.Trigger asChild>
        <Button testID="number-submit">Review changes</Button>
      </Form.Trigger>
      <Text testID="number-result">{result || 'Awaiting review'}</Text>
    </Form>
  )
}
