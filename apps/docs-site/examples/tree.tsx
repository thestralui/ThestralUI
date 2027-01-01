import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { Tree } from 'thestralui/tree'

export const summary = 'Choose folders to keep available offline.'
export const variants =
  'Use multiple to select several folders. Open a branch with defaultExpanded or control expanded yourself.'
export const accessibility =
  'Move between visible folders with the arrow keys. Press Space to select a folder. Closing a branch keeps its selections.'

const folders = [
  {
    id: 'studio',
    label: 'Studio',
    children: [
      { id: 'drafts', label: 'Drafts' },
      { id: 'photos', label: 'Photos' },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    children: [{ id: 'travel', label: 'Travel' }],
  },
]

export default function Example() {
  const [selected, setSelected] = useState(['photos'])
  return (
    <YStack gap={12}>
      <Tree
        label="Offline folders"
        nodes={folders}
        multiple
        defaultExpanded={['studio']}
        value={selected}
        onValueChange={setSelected}
      />
      <Text>Folders available offline: {selected.length}</Text>
    </YStack>
  )
}
