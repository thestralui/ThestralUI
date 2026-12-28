import { useState } from 'react'
import { Button, Progress, Text, YStack } from 'thestralui'

export const summary = 'Show completion against a known total.'
export const variants =
  'Set max to use your own scale. Leave value unset for an indeterminate progress state.'
export const accessibility =
  'Name the progress bar and show the current count as text. The root exposes its range and current value to assistive technology.'

export default function Example() {
  const [count, setCount] = useState(1)
  return (
    <YStack gap="2" w={200}>
      <Text>{count} of 4 chapters reviewed</Text>
      <Progress value={count} max={4} aria-label="Chapter review">
        <Progress.Indicator backgroundColor="color" />
      </Progress>
      <Button size="sm" onPress={() => setCount(count === 4 ? 0 : count + 1)}>
        {count === 4 ? 'Start again' : 'Review next'}
      </Button>
    </YStack>
  )
}
