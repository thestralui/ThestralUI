import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { SwipeActionRow } from 'thestralui/swipe-action-row'

export const summary =
  'Open an invitation by tapping the row, or swipe to reveal its archive action.'
export const variants =
  'Use readOnly to allow opening the invitation while hiding the action. Use disabled to pause both actions while saving.'
export const accessibility =
  'The actions button provides a keyboard alternative to swiping. Escape hides the action.'

export default function Example() {
  const [archived, setArchived] = useState(false)
  const [details, setDetails] = useState(false)
  return (
    <SwipeActionRow
      label="Museum invitation"
      onOpen={() => setDetails((shown) => !shown)}
      action={{
        title: archived ? 'Restore' : 'Archive',
        systemImage: archived ? 'tray' : 'archivebox',
        onPress: () => setArchived((current) => !current),
      }}
    >
      <YStack gap={4} padding={12}>
        <Text fontWeight="600">Museum invitation</Text>
        <Text>{archived ? 'Archived' : 'Inbox'}</Text>
        {details && <Text>Meet at the east entrance on Saturday at 10 am.</Text>}
      </YStack>
    </SwipeActionRow>
  )
}
