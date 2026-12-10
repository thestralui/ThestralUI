import { AnimatePresence } from '@thestralui/animate-presence'
import { useRef, useState } from 'react'
import { Button, Paragraph, Square, YStack } from 'thestralui'

export function AnimatePresenceExitTest() {
  const [shown, setShown] = useState(true)
  const start = useRef(0)
  const [observations, record] = useState<number[]>([])
  const last = observations.at(-1)
  return (
    <YStack gap="3" padding="3" alignItems="flex-start">
      <Button
        onPress={() => {
          start.current = performance.now()
          setShown((v) => !v)
        }}
      >
        {shown ? 'Hide (trigger exit)' : 'Show'}
      </Button>
      <AnimatePresence
        onExitComplete={() => {
          const elapsed = performance.now() - start.current
          record((values) => [...values, elapsed])
        }}
      >
        {shown && (
          <Square
            key="immediate"
            bg="blue-600"
            size={52}
            scale="exit:0.5"
            opacity="exit:0"
            transition="none"
          />
        )}
      </AnimatePresence>
      <Paragraph>Exit count: {observations.length}</Paragraph>
      <Paragraph>
        Exit time: {last === undefined ? 'N/A' : Math.round(last) + 'ms'}
      </Paragraph>
      {last !== undefined && <Paragraph>{last < 100 ? 'PASS' : 'FAIL'}</Paragraph>}
    </YStack>
  )
}
