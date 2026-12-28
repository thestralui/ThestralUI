import { cloneElement, type ReactElement } from 'react'
import { getSize, getSpace } from '@thestralui/get-token'
import {
  Text,
  View,
  createStyledContext,
  styled,
  useTheme,
  withStaticProperties,
  type SizeTokens,
} from '@thestralui/web'

export const ButtonContext = createStyledContext<{ size: SizeTokens }>({ size: '5' })
const tokenKey = (size: SizeTokens) => (size === true ? '4' : size)
export const ButtonFrame = styled(View, {
  context: ButtonContext,
  displayName: 'Button',
  backgroundColor: 'background',
  flexDirection: 'row',
  alignItems: 'center',
  height: 'auto',
  transition: 'bouncy',
  opacity: 'press:0.9',
  scale: 'press:0.97',
  variants: {
    size: styled.dynamic<SizeTokens>((size, { tokens }) => {
      const key = tokenKey(size)
      return {
        height: tokens.size[key as keyof typeof tokens.size],
        borderRadius: tokens.radius[key as keyof typeof tokens.radius],
        gap: tokens.space[key as keyof typeof tokens.space].val / 5,
        paddingHorizontal: getSpace(key).val * 0.9,
      }
    }),
  },
  defaultVariants: { size: '5' },
})
export const ButtonText = styled(Text, {
  context: ButtonContext,
  displayName: 'ButtonText',
  userSelect: 'none',
  color: 'color',
  variants: {
    size: styled.dynamic<SizeTokens>((size, { font }) => ({
      fontSize: font?.size[tokenKey(size) as keyof typeof font.size],
    })),
  },
})
function Icon({
  children,
}: {
  children: ReactElement<{ size?: number; color?: string }>
}) {
  const { size } = ButtonContext.useStyledContext()
  const theme = useTheme()
  return cloneElement(children, {
    size: getSize(size).val * 0.4,
    color: theme.color?.get(),
  })
}
const Sample = withStaticProperties(ButtonFrame, {
  Text: ButtonText,
  Icon,
  Props: ButtonContext.Provider,
})
export function StyledButtonAnimationAuto() {
  return (
    <Sample id="test">
      <Sample.Text>Press sample</Sample.Text>
    </Sample>
  )
}
