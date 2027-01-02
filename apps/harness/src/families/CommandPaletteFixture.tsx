import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { CommandPalette } from 'thestralui/command-palette'

export function CommandPaletteFixture() {
  const [section, setSection] = useState('Inbox')
  return (
    <YStack gap={12}>
      <Text>{section}</Text>
      <CommandPalette
        label="Go to"
        commands={['Inbox', 'Drafts', 'Sent'].map((label) => ({
          label,
          value: label,
          run: () => setSection(label),
        }))}
      />
    </YStack>
  )
}
