import { YStack, styled } from 'thestralui'

export const MyComponent = styled(YStack, {
  displayName: 'MyComponent',
  bg: 'red',

  variants: {
    blue: {
      true: {
        bg: 'blue',
      },
    },
  } as const,
})
