import { Input, styled } from 'thestralui'

const TextInput2 = styled(Input, {
  displayName: 'ValidationEntry',
  borderWidth: 1,
  borderRadius: 4,
  color: 'green',
  variants: {
    state: {
      invalid: {
        borderWidth: 2,
        borderRadius: 100,
        color: 'red',
        borderColor: 'red focus:green',
      },
    },
  } as const,
})

export function StyledStyleableInputVariant() {
  return <TextInput2 aria-label="Validation field" id="input" state="invalid" />
}
