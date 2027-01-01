import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { CommandPalette } from 'thestralui/command-palette'

export const summary =
  'Open project commands from a button or press Control or Command and K.'
export const variants = 'Add keywords for synonyms and disable unavailable actions.'
export const accessibility =
  'The search field takes focus when the dialog opens. Escape closes results first, then the dialog.'

export default function Example() {
  const [view, setView] = useState('Board')
  return (
    <YStack gap={12}>
      <Text>Current view: {view}</Text>
      <CommandPalette
        label="Switch view"
        commands={['Board', 'List', 'Calendar'].map((name) => ({
          label: name,
          value: name,
          disabled: name === view,
          run: () => setView(name),
        }))}
      />
    </YStack>
  )
}
