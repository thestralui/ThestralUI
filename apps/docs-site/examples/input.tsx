import { useState } from 'react'
import { Input, Label, YStack } from 'thestralui'

export const summary =
  'Reveal a sample password or clear an estimated distance without leaving the field.'
export const variants =
  'Use action for one button. Add a short prefix or suffix for a qualifier or unit.'
export const accessibility =
  'Keep units in the label. Name each action for what it does next, such as Show password or Hide password.'

export default function Example() {
  const [shown, setShown] = useState(false)
  const [distance, setDistance] = useState('12')
  return (
    <YStack gap={16}>
      <YStack gap={6}>
        <Label htmlFor="sample-password">Sample password</Label>
        <Input
          id="sample-password"
          aria-label="Sample password"
          type={shown ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          defaultValue="example"
          action={{
            label: shown ? 'Hide password' : 'Show password',
            onPress: () => setShown((current) => !current),
          }}
        />
      </YStack>
      <YStack gap={6}>
        <Label htmlFor="trail-distance">Distance in kilometres</Label>
        <Input
          id="trail-distance"
          aria-label="Distance in kilometres"
          inputMode="decimal"
          prefix="About"
          suffix="km"
          value={distance}
          onChange={(event) => setDistance(event.target.value)}
          action={{
            label: 'Clear',
            disabled: !distance,
            onPress: () => setDistance(''),
          }}
        />
      </YStack>
    </YStack>
  )
}
