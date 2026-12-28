import { useState } from 'react'
import { AnimatePresence, Button, Text, YStack } from 'thestralui'

export const summary = 'Transition between two keyed checkpoint readings.'
export const variants =
  'Use sync to overlap transitions or wait to finish the old reading before showing the next.'
export const accessibility =
  'Keep the live region mounted so assistive technology can announce the changing reading.'

export default function Example() {
  const [summit, setSummit] = useState(false)
  return (
    <YStack gap={12}>
      <Button onPress={() => setSummit(!summit)}>Switch checkpoint</Button>
      <YStack aria-live="polite">
        <AnimatePresence initial={false} mode="wait">
          <Text
            key={summit ? 'summit' : 'pass'}
            transition="quick"
            opacity="1 enter:0 exit:0"
          >
            {summit ? 'Summit · 940 m' : 'Mountain pass · 620 m'}
          </Text>
        </AnimatePresence>
      </YStack>
    </YStack>
  )
}
