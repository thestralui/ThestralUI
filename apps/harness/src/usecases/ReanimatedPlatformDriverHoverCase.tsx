import {
  setupPlatformDriver,
  type PlatformDriverPseudoState,
} from '@thestralui/constants'
import { useEffect, useReducer } from 'react'
import { Button, Square, XStack, YStack } from 'thestralui'

declare global {
  interface Window {
    driveHover?: (hovered: boolean) => void
    bumpTick?: () => void
    toggleActive?: () => void
  }
}

const receivers = new Set<(state: PlatformDriverPseudoState) => void>()
setupPlatformDriver({
  pseudo: {
    subscribe(_node, onChange) {
      receivers.add(onChange)
      return () => {
        receivers.delete(onChange)
      }
    },
  },
})

export function ReanimatedPlatformDriverHoverCase() {
  const [revision, resize] = useReducer((n: number) => n + 1, 0)
  const [selected, select] = useReducer((v) => !v, false)
  useEffect(() => {
    window.driveHover = (hovered) =>
      receivers.forEach((update) => update({ hovered, pressed: false }))
    window.bumpTick = resize
    window.toggleActive = select
    return () => {
      delete window.driveHover
      delete window.bumpTick
      delete window.toggleActive
    }
  }, [])
  return (
    <YStack padding="4" gap="3">
      <Square
        testID="driver-square"
        size={120 + (revision % 2)}
        bg={
          selected
            ? 'rgb(0, 0, 255) hover:rgb(0, 255, 0)'
            : 'rgb(255, 0, 0) hover:rgb(0, 255, 0)'
        }
      />
      <XStack gap="3">
        <Button testID="driver-bump" onPress={resize}>
          Resize
        </Button>
        <Button testID="driver-toggle" onPress={select}>
          Change base color
        </Button>
      </XStack>
    </YStack>
  )
}
