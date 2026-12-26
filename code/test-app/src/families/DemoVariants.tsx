import { useState, type ReactNode } from 'react'
import { Button, H3, XStack, YStack } from 'thestralui'

// Keep the example identical across entry points. Mount one at a time so
// focus scopes, form controls and portals cannot interfere with one another.
export function DemoVariants<T extends { label: string }>({
  title,
  variants,
  children,
}: {
  title: string
  variants: readonly T[]
  children: (variant: T) => ReactNode
}) {
  const [index, choose] = useState(0)
  return (
    <YStack width="100%" maxWidth={460} p="4" gap="3">
      <H3 size="6">{title}</H3>
      <XStack gap="2" flexWrap="wrap" role="group" aria-label="Import source">
        {variants.map(({ label }, i) => (
          <Button
            key={label}
            size="sm"
            testID={`demo-source-${i}`}
            aria-pressed={index === i}
            theme={index === i ? 'blue' : undefined}
            onPress={() => choose(i)}
          >
            {label}
          </Button>
        ))}
      </XStack>
      <YStack key={index} gap="3" testID="demo-example">
        {children(variants[index])}
      </YStack>
    </YStack>
  )
}
