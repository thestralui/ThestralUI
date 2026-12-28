import {
  Button,
  SizableText,
  YStack,
  createStyledContext,
  createStyledHOC,
  isWeb,
  styled,
} from 'thestralui'

export const CustomButtonContext = createStyledContext<{ color?: string; size?: string }>(
  { size: '4', color: undefined }
)
const colors = {
  green: { color: isWeb ? 'green dark:green-300' : 'green' },
  red: { color: 'red' },
  blue: { color: isWeb ? 'blue dark:blue-300' : 'blue' },
} as const
const base = {
  context: CustomButtonContext,
  render: 'button',
  justifyContent: 'center',
  alignItems: 'center',
  flexDirection: 'row',
  cursor: 'pointer',
  outlineWidth: 'focus-visible:2px',
  outlineStyle: 'focus-visible:solid',
  outlineColor: 'focus-visible:currentColor',
  padding: '3',
  borderRadius: '4',
  backgroundColor: 'background',
} as const
const Palette = styled(YStack, { ...base, variants: { color: colors } })
const Expression = styled(YStack, {
  ...base,
  variants: {
    variant: { primary: colors.blue, link: { color: 'green hover:red' } },
  },
} as const)
const Press = styled(YStack, {
  ...base,
  color: 'green press:red',
  backgroundColor: isWeb ? 'background press:black' : 'background',
} as const)
const PaletteText = styled(SizableText, {
  context: CustomButtonContext,
  variants: { color: colors },
})
const ExpressionText = styled(SizableText, {
  context: CustomButtonContext,
  color: 'color',
})
const PressText = styled(SizableText, {
  context: CustomButtonContext,
  variants: { color: { red: colors.red, green: colors.green } },
})

const PaletteButton = createStyledHOC(Palette, ({ children, ...props }, ref) => (
  <Palette ref={ref} {...props}>
    <PaletteText>{children}</PaletteText>
  </Palette>
))
const VariantButton = createStyledHOC(Expression, ({ children, ...props }, ref) => (
  <Expression ref={ref} {...props}>
    <ExpressionText>{children}</ExpressionText>
  </Expression>
))
const PressButton = createStyledHOC(Press, ({ children, ...props }, ref) => (
  <Press ref={ref} {...props}>
    <PressText>{children}</PressText>
  </Press>
))

export function StyledContextColor() {
  return (
    <YStack gap="2">
      <Button
        testID="standard-button-green"
        backgroundColor={isWeb ? 'white dark:background-hover' : undefined}
      >
        <Button.Text color={colors.green.color}>Explicit foreground</Button.Text>
      </Button>
      {(['red', 'green'] as const).map((color) => (
        <PaletteButton
          testID={`custom-button-${color}`}
          key={color}
          color={color}
          backgroundColor={isWeb && color === 'red' ? 'black' : undefined}
        >
          {color}
        </PaletteButton>
      ))}
      <CustomButtonContext.Provider color="blue">
        <Palette testID="context-frame-blue">
          <PaletteText testID="context-text-blue">Provided palette</PaletteText>
        </Palette>
      </CustomButtonContext.Provider>
      <CustomButtonContext.Provider color={colors.green.color}>
        <Expression testID="context-ref-button-link">
          <ExpressionText testID="context-ref-text-link">
            Provided foreground
          </ExpressionText>
        </Expression>
      </CustomButtonContext.Provider>
      <VariantButton variant="primary" testID="context-ref-button-primary">
        Primary foreground
      </VariantButton>
      <PressButton disableClassName testID="press-style-button">
        Press to change foreground
      </PressButton>
    </YStack>
  )
}
