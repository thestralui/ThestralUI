import type { ComponentProps } from 'react'
import { Field, Input, styled } from 'thestralui'

export const FixtureField = styled(Field, { gap: '2' })
export const FixtureFieldLabel = styled(Field.Label, {
  fontWeight: '600',
  color: 'color-11',
})
export const FixtureFieldDescription = styled(Field.Description, {
  fontSize: '2',
  color: 'color-10',
})
export const FixtureFieldError = styled(Field.Error, { fontSize: '2', color: 'red-600' })

export function FixtureFieldInput(input: ComponentProps<typeof Input>) {
  const { valid } = Field.useFieldState()
  return (
    <Input {...input} borderColor={valid === false ? 'red-500' : input.borderColor} />
  )
}
