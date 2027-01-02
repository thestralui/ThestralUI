import { useState } from 'react'
import { Button, YStack } from 'thestralui'
import { Steps } from 'thestralui/steps'

export const summary = 'Follow the stages of a transfer.'
export const variants = 'Pass the number of finished stages and the name of each stage.'
export const accessibility =
  'The labelled progress bar gives the count. Each row includes its status in words.'

const stages = [
  { id: 'start', title: 'Details', detail: 'Choose a recipient.' },
  { id: 'review', title: 'Review', detail: 'Check the amount and fees.' },
  { id: 'send', title: 'Send', detail: 'Confirm the transfer.' },
]

export default function Example() {
  const [done, setDone] = useState(1)
  return (
    <YStack gap={12}>
      <Steps label="Transfer" entries={stages} completed={done} />
      <Button onPress={() => setDone((done + 1) % 4)}>
        {done === stages.length ? 'Start again' : 'Finish stage'}
      </Button>
    </YStack>
  )
}
