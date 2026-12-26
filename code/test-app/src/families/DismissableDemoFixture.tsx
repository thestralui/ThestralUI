import { Dismissable, DismissableBranch } from '@thestralui/dismissable'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export function DismissableDemoFixture() {
  const [branches] = useState(() => new Set<HTMLElement>())
  const [open, setOpen] = useState(true)
  const [expanded, setExpanded] = useState(false)
  return (
    <YStack p="4" gap="3">
      {open ? (
        <>
          <Dismissable branches={branches} onDismiss={() => setOpen(false)}>
            <YStack gap="2" p="3" bg="color-3">
              <Text>Weekend service changes</Text>
              {expanded && <Text>Trains stop at East Park instead of Hill Road.</Text>}
              <Button onPress={() => setOpen(false)}>Dismiss notice</Button>
            </YStack>
          </Dismissable>
          <DismissableBranch branches={branches}>
            <Button aria-expanded={expanded} onPress={() => setExpanded(!expanded)}>
              Route details
            </Button>
          </DismissableBranch>
        </>
      ) : (
        <Button onPress={() => setOpen(true)}>Read notice</Button>
      )}
    </YStack>
  )
}
