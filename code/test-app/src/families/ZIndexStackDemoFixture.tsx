import {
  StackZIndexContext,
  StackZIndexRoot,
  ZIndexHardcodedContext,
  ZIndexStackContext,
} from '@thestralui/z-index-stack'
import { useContext, useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

function Annotation() {
  const depth = useContext(ZIndexStackContext)
  const pin = useContext(ZIndexHardcodedContext)
  return (
    <YStack zIndex={pin ?? depth} bg="color-5" p="3" marginTop="-2" marginLeft="4">
      <Text>{pin ? `Pinned at ${pin}` : `Annotation at depth ${depth}`}</Text>
    </YStack>
  )
}

export function ZIndexStackDemoFixture() {
  const [pinned, pin] = useState(false)
  return (
    <StackZIndexRoot>
      <YStack gap="2" p="4">
        <Text bg="color-3" p="4">
          Document preview
        </Text>
        <StackZIndexContext zIndex={pinned ? 10 : undefined}>
          <Annotation />
        </StackZIndexContext>
        <Button onPress={() => pin(!pinned)}>{pinned ? 'Unpin note' : 'Pin note'}</Button>
      </YStack>
    </StackZIndexRoot>
  )
}
