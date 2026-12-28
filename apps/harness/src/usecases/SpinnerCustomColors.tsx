import { SizableText, Spinner, useThemeName, YStack } from 'thestralui'

const custom = [
  ['custom-red', 'customRed'],
  ['custom-blue', 'customBlue'],
  ['custom-green', 'customGreen'],
  ['test-different', 'testsomethingdifferent'],
] as const

export function SpinnerCustomColors() {
  const paletteColor = useThemeName().startsWith('dark') ? 'green-600' : 'green-700'
  return (
    <YStack gap="4" p="4">
      <Spinner id="spinner-default" aria-label="Loading" />
      {custom.map(([id, token]) => (
        <Spinner key={id} id={`spinner-${id}`} color={token} aria-label="Loading" />
      ))}
      <SizableText id="palette-reference" color={paletteColor}>
        Palette reference
      </SizableText>
      <Spinner color={paletteColor} id="spinner-palette" aria-label="Loading" />
    </YStack>
  )
}
