import { Profiler, useReducer } from 'react'
import { Button, Square, YStack } from 'thestralui'

declare global {
  interface Window {
    __commits: number
  }
}

export function AvoidRerendersHoverCase() {
  const [revision, rerender] = useReducer((n: number) => n + 1, 0)
  return (
    <YStack padding="3" gap="3" alignItems="flex-start">
      <Button testID="avoid-rerenders-bump" onPress={rerender}>
        Render {revision + 1}
      </Button>
      <Profiler
        id="hover-sample"
        onRender={(_, phase) => {
          window.__commits = phase === 'mount' ? 1 : window.__commits + 1
        }}
      >
        <Square
          testID="avoid-rerenders-square"
          size={120}
          transition="0ms"
          bg="rgb(255, 0, 0) hover:rgb(0, 255, 0)"
        />
      </Profiler>
    </YStack>
  )
}
