import { fixturePalette } from './fixturePalette'
import { Text, styled } from 'thestralui/styling'

export const SandboxHeading = styled(Text, {
  render: 'h1',
  color: 'color',
  backgroundColor: `background press:${fixturePalette.pressed}`,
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
