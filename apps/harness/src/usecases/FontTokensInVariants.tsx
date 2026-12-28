import { styled, Text } from 'thestralui'

export const FontTokensInVariants = styled(Text, {
  displayName: 'MonospaceHeadingProbe',
  variants: {
    type: { H1: { fontSize: '1', fontFamily: 'monospace' } },
  } as const,
  defaultVariants: { type: 'H1' },
})
