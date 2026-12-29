import { useState } from 'react'
import { Alert } from '@thestralui/private-ui/alert'
import { Button } from 'thestralui'

export const summary = 'Give an update inline while the reader continues their task.'
export const variants =
  'Info and success announce routine updates. Warning and danger call attention to urgent changes.'
export const accessibility =
  'The message stays in the reading order. The action and dismiss button have separate accessible names.'

export default function Example() {
  const [state, setState] = useState<'offline' | 'saved' | 'dismissed'>('offline')

  if (state === 'dismissed') {
    return <Button onPress={() => setState('offline')}>Show sync warning</Button>
  }

  const offline = state === 'offline'
  return (
    <Alert
      variant={offline ? 'warning' : 'success'}
      title={offline ? 'Sync paused' : 'Draft saved'}
      description={offline ? 'Your draft is stored on this device.' : undefined}
      action={
        offline ? (
          <Button onPress={() => setState('saved')}>Retry sync</Button>
        ) : undefined
      }
      onDismiss={() => setState('dismissed')}
      dismissLabel="Dismiss sync update"
    />
  )
}
