import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { CommandPalette } from 'thestralui/command-palette'

export const summary =
  'Open project commands from a button or press Control or Command and K.'
export const variants =
  'Group views by section. Type a view number and press Enter to switch views.'
export const accessibility =
  'The search field takes focus when the dialog opens. Escape closes results first, then the dialog.'

export default function Example() {
  const [view, setView] = useState('Board')
  return (
    <YStack gap={12}>
      <Text>Current view: {view}</Text>
      <CommandPalette
        label="Switch view"
        placeholder="Search views by name or number"
        commands={['Board', 'List', 'Calendar'].map((name, index) => ({
          label: name,
          value: name,
          section: name === 'Calendar' ? 'Schedule' : 'Tasks',
          keywords: [String(index + 1)],
          shortcut: name === view ? undefined : `${index + 1} ↵`,
          disabled: name === view,
          run: () => setView(name),
        }))}
      />
    </YStack>
  )
}
