import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Form, Text } from 'thestralui'
import {
  FixtureField,
  FixtureFieldError,
  FixtureFieldInput,
  FixtureFieldLabel,
} from './FieldFixtureParts'

export function FieldReactHookFormBridgeCase() {
  const form = useForm<{ email: string }>()
  const [submitted, setSubmitted] = useState(false)
  const submitEmail = form.handleSubmit(() => setSubmitted(true))
  const emailError = form.formState.errors.email?.message
  return (
    <Form
      gap="3"
      errors={emailError ? { email: emailError } : undefined}
      onSubmit={() => void submitEmail()}
    >
      <FixtureField name="email">
        <FixtureFieldLabel>Email</FixtureFieldLabel>
        <FixtureFieldInput
          testID="rhf-email"
          type="email"
          {...form.register('email', { required: 'Email is required' })}
        />
        <FixtureFieldError />
      </FixtureField>
      <Form.Trigger asChild>
        <Button testID="rhf-submit">Submit</Button>
      </Form.Trigger>
      <Text testID="rhf-status">{submitted ? 'submitted' : 'idle'}</Text>
    </Form>
  )
}
