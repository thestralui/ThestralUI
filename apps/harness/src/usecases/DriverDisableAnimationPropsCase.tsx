import { useState } from 'react'
import { styled, View, YStack } from 'thestralui'

const Preview = styled(View, {
  display: 'flex',
  flexDirection: 'column',
  position: 'relative',
  overflow: 'hidden',
  justifyContent: 'center',
  alignItems: 'center',
  width: 100,
  height: 100,
  transition: 'quick',
  bg: 'background',
  opacity: 1,
  variants: {
    active: {
      true: { opacity: 0.5, bg: 'color' },
    },
  } as const,
})

export function DriverDisableAnimationPropsCase() {
  const [dimmed, setDimmed] = useState(false)
  const toggle = () => setDimmed((value) => !value)

  return (
    <YStack p={20} gap="2">
      <Preview
        data-testid="animated-box"
        active={dimmed}
        role="button"
        tabIndex={0}
        aria-label="Change preview opacity"
        onPress={toggle}
      />
      <View className="fixture-control" render="button" testID="trigger" onPress={toggle}>
        {dimmed ? 'Restore opacity' : 'Dim preview'}
      </View>
    </YStack>
  )
}
