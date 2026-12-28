import { Text, useTheme, YStack } from 'thestralui'

export function UseTheme() {
  const palette = useTheme()
  const token = palette['color-1']
  const semantic = palette.background
  return (
    <YStack gap="2">
      <Text id="token-val" fontFamily="monospace">
        {token?.val}
      </Text>
      <Text id="token-get" fontFamily="monospace">
        {token?.get()}
      </Text>
      <Text id="theme-val" fontFamily="monospace">
        {semantic?.val}
      </Text>
      <Text id="theme-get" fontFamily="monospace">
        {semantic?.get()}
      </Text>
    </YStack>
  )
}
