import { Button, Field, Form, Text } from 'thestralui'
import { useState } from 'react'
import { FixtureFieldInput } from '../usecases/FieldFixtureParts'

export function FormsFixture() {
  const [status, setStatus] = useState('Empty')
  return (
    <Form onSubmit={() => setStatus('Submitted')} gap="3">
      <Field name="email">
        <Field.Label>Email</Field.Label>
        <FixtureFieldInput
          type="email"
          onChangeText={(value) => setStatus(value ? 'Ready' : 'Empty')}
        />
      </Field>
      <Form.Trigger asChild>
        <Button>Submit</Button>
      </Form.Trigger>
      <Text>{status}</Text>
    </Form>
  )
}
