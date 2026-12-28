import { useState } from 'react'
import { AlertDialog, Button, Text, XStack, YStack } from 'thestralui'

export const summary = 'Confirm a change that would discard a draft.'
export const variants =
  'Use Cancel for the safe choice and Destructive for the action that discards data.'
export const accessibility =
  'Give the alert a title and describe the consequence before presenting the choices.'

export default function Example() {
  const [discarded, setDiscarded] = useState(false)
  return (
    <YStack gap={12}>
      <AlertDialog>
        <AlertDialog.Trigger asChild>
          <Button variant="outlined">Discard draft</Button>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay opacity={0.6} />
          <AlertDialog.Content gap={12}>
            <AlertDialog.Title>Discard the route draft?</AlertDialog.Title>
            <AlertDialog.Description>
              Your unsaved waypoints will be removed.
            </AlertDialog.Description>
            <XStack gap={8}>
              <AlertDialog.Cancel asChild>
                <Button>Keep draft</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Destructive asChild>
                <Button variant="outlined" onPress={() => setDiscarded(true)}>
                  Discard
                </Button>
              </AlertDialog.Destructive>
            </XStack>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>
      <Text role="status">
        {discarded ? 'Draft discarded.' : 'Draft has unsaved waypoints.'}
      </Text>
    </YStack>
  )
}
