import { useState } from 'react'
import { Button, Form, Portal, Text } from 'thestralui'
import {
  FixtureField,
  FixtureFieldDescription,
  FixtureFieldError,
  FixtureFieldInput,
  FixtureFieldLabel,
} from './FieldFixtureParts'

type Fields = Record<'firstName' | 'lastName' | 'email' | 'username', string>

function checkUsername(value: unknown) {
  if (String(value ?? '').length < 3) return 'Username must be at least 3 characters'
  if (value === 'reserved') {
    return new Promise<string>((done) => {
      setTimeout(() => done('Username is reserved'), 500)
    })
  }
  return null
}

export function FieldValidatedSignupCase() {
  const [status, setStatus] = useState('idle')
  const [serverError, setServerError] = useState<Record<string, string>>({})
  return (
    <Form<Fields>
      gap="3"
      errors={serverError}
      onSubmit={({ email }, { reason }) => {
        if (email !== 'used@example.com') {
          setStatus(`submitted: ${reason}`)
          return
        }
        setStatus('server error')
        setTimeout(
          () => setServerError({ email: 'That email is already registered' }),
          25
        )
      }}
    >
      <FixtureField name="firstName" testID="signup-first-name-field">
        <FixtureFieldLabel>First name</FixtureFieldLabel>
        <FixtureFieldInput required testID="signup-first-name" />
        <FixtureFieldDescription>Shown on your profile</FixtureFieldDescription>
        <Portal>
          <FixtureFieldDescription
            testID="signup-first-name-portaled-description"
            display="none"
          >
            Supplemental first-name description
          </FixtureFieldDescription>
        </Portal>
        <FixtureFieldError />
      </FixtureField>
      <FixtureField name="lastName">
        <FixtureFieldLabel>Last name</FixtureFieldLabel>
        <FixtureFieldInput required testID="signup-last-name" />
        <FixtureFieldError />
      </FixtureField>
      <FixtureField name="email">
        <FixtureFieldLabel>Email</FixtureFieldLabel>
        <FixtureFieldInput required type="email" testID="signup-email" />
        <FixtureFieldDescription>Account email</FixtureFieldDescription>
        <FixtureFieldError />
      </FixtureField>
      <FixtureField name="username" validationMode="onBlur" validate={checkUsername}>
        <FixtureFieldLabel>Username</FixtureFieldLabel>
        <FixtureFieldInput required testID="signup-username" />
        <FixtureFieldDescription>Checked on blur</FixtureFieldDescription>
        <FixtureFieldError />
      </FixtureField>
      <Form.Trigger asChild>
        <Button testID="signup-submit">Submit</Button>
      </Form.Trigger>
      <Text testID="signup-status">{status}</Text>
    </Form>
  )
}
