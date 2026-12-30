import { styled } from 'thestralui/styling'
import { Text } from 'react-native'

function Caption({ children }: { children?: string }) {
  return <Text>{children}</Text>
}

// A custom host without style props must gain text styles in both the defaults and variants.
export const SomeTextComponent = styled(
  Caption,
  { color: 'background', variants: { foo: { true: { color: 'background' } } } as const },
  { isText: true }
)
