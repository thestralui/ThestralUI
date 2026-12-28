import { Surface, YStack } from 'thestralui'

export function SurfaceCase() {
  return (
    <YStack gap="2" width={80}>
      <Surface testID="surface-bare" height={32} />
      <Surface testID="surface-outlined" height={32} outlined rounded />
      <Surface testID="surface-filled" height={32} filled />
      {([1, 2] as const).map((level) => (
        <Surface
          key={level}
          testID={`surface-level-${level}`}
          height={32}
          level={level}
          filled
        />
      ))}
      <Surface
        testID="surface-interactive"
        height={32}
        interactive
        filled
        outlined
        rounded
      />
    </YStack>
  )
}
