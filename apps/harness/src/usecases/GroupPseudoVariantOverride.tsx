import { styled, View, YStack } from 'thestralui'

const Swatch = styled(View, {
  pointerEvents: 'none',
  width: 80,
  height: 48,
  backgroundColor: 'blue',
  opacity: '1 group-hover/testy:0.4 group-press/testy:0.6',
  variants: {
    activeColors: {
      true: {
        backgroundColor: 'green group-hover/testy:yellow group-press/testy:red',
        opacity: 'group-hover/testy:1 group-press/testy:1',
      },
    },
  } as const,
})

export function GroupPseudoVariantOverride() {
  return (
    <YStack gap="3" padding="3">
      {(['base', 'action'] as const).map((mode) => (
        <View key={mode} id={`${mode}-group`} group="testy" width={80} height={48}>
          <Swatch id={`${mode}-overlay`} activeColors={mode === 'action'} />
        </View>
      ))}
    </YStack>
  )
}
