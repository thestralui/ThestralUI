import { useReducer } from 'react'
import { Button, Configuration, Paragraph, View, YStack } from 'thestralui'
import { animationsNative } from '../thestralui.config'

export function NativeMixedDriverCase() {
  const [tall, resize] = useReducer((v) => !v, false)
  const [revision, rerender] = useReducer((n: number) => n + 1, 0)
  return (
    <Configuration animationDriver={animationsNative}>
      <YStack alignItems="center" padding="4" gap="3">
        <Button
          id="native-mixed-driver-toggle"
          testID="native-mixed-driver-toggle"
          onPress={resize}
        >
          Change height
        </Button>
        <View
          id="native-mixed-driver-node"
          testID="native-mixed-driver-node"
          transition="300ms"
          width={120}
          bg="blue-600"
          opacity={tall ? 0 : 1}
          height={tall ? 160 : 40}
        />
        <Paragraph id="native-mixed-driver-status" testID="native-mixed-driver-status">
          {tall ? 'expanded-target' : 'collapsed-target'}
        </Paragraph>
        <Button id="native-pseudo-only-rerender" onPress={rerender}>
          Re-render
        </Button>
        <View
          id="native-pseudo-only-node"
          width={80}
          height={80}
          opacity="hover:0.2"
          transition="300ms"
          bg="green-600"
        />
        <Paragraph id="native-pseudo-only-render-count">{revision}</Paragraph>
      </YStack>
    </Configuration>
  )
}
