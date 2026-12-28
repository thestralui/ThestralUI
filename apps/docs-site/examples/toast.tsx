import { Button, Toast, toast } from 'thestralui'

export const summary = 'Acknowledge a completed export with a brief notification.'
export const variants =
  'Use toast.success or toast.error for a result, configure duration on the root, and choose a viewport position for the list.'
export const accessibility =
  'Keep the message concise. Provide a close control and use a persistent page message if users must act on the result.'

export default function Example() {
  return (
    <Toast position="top-right" closeButton>
      <Button onPress={() => toast.success('Index exported')}>Export index</Button>
      <Toast.Viewport>
        <Toast.List />
      </Toast.Viewport>
    </Toast>
  )
}
