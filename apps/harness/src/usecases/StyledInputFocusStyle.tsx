import { Input, styled } from 'thestralui'

const StyledInput = styled(Input, {
  variants: {
    indicator: {
      visible: { borderColor: 'red focus:blue', borderWidth: '5px focus:10px' },
    },
  } as const,
})

export function StyledInputFocusStyle() {
  return <StyledInput aria-label="Focus indicator" indicator="visible" />
}
