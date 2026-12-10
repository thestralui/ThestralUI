import { Text, styled } from '@thestralui/core'

export const SandboxHeading = styled(Text, {
  render: 'h1',
  color: 'color',
  backgroundColor: 'background press:red',
  variants: {
    size: {
      large: {
        fontSize: '2xl',
      },
      small: {
        fontSize: 'base',
      },
    },
  },
})
