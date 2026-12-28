import { useCallback, useState, type PropsWithChildren } from 'react'
import { Text, YStack, type ThestralUIElement } from 'thestralui'

export function TimedRender({ children }: PropsWithChildren) {
  const [start] = useState(() => performance.now())
  const [elapsed, setElapsed] = useState<number>()
  const onMount = useCallback(
    (node: ThestralUIElement | null) => {
      if (node) setElapsed(performance.now() - start)
    },
    [start]
  )

  return (
    <YStack ref={onMount} maxWidth="100%">
      {elapsed !== undefined && <Text>Took {elapsed}ms</Text>}
      {children}
    </YStack>
  )
}
