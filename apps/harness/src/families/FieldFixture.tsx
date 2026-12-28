import { Field, FieldStyledContext, Input, YStack, isWeb, styled } from 'thestralui'
import { FixtureFieldInput } from '../usecases/FieldFixtureParts'

const ValidationMessage = styled(Field.Error, {
  context: FieldStyledContext,
  variants: { invalid: { true: { color: isWeb ? 'red-700 dark:red-500' : 'red-700' } } },
})

export function FieldFixture() {
  return (
    <YStack gap="3">
      <Field
        name="address"
        validationMode="onBlur"
        validate={(value) =>
          String(value).endsWith('@example.com')
            ? null
            : 'Expected the example.com domain'
        }
      >
        <Field.Label>Contact address</Field.Label>
        <FixtureFieldInput placeholder="Contact address" />
        <ValidationMessage />
      </Field>
      <Input aria-label="Next field" placeholder="Next field" />
    </YStack>
  )
}
