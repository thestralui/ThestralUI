import { useState } from 'react'
import { Button, Text, XStack, YStack } from 'thestralui'
import { useUndoHistory } from 'thestralui/glass/native'
import { ReorderableList } from 'thestralui/reorderable-list'

export const summary = 'Rearrange a playlist and undo or redo a move.'
export const variants =
  'Use defaultValue for a starting order or keep the IDs in state to save the playlist. Use readOnly to show a finished list.'
export const accessibility =
  'Each row offers Move up and Move down. Keyboard users can also pick a track, choose a destination or cancel with Escape.'

const tracks = [
  { id: 'light', title: 'First Light' },
  { id: 'train', title: 'Westbound' },
  { id: 'home', title: 'East of Home' },
]

export default function Example() {
  const [order, setOrder] = useState<readonly string[]>(() =>
    tracks.map((item) => item.id)
  )
  const { history, canUndo, canRedo } = useUndoHistory()

  function accept(next: readonly string[]) {
    const before = order
    setOrder(next)
    history.record(
      'Reorder playlist',
      () => setOrder(before),
      () => setOrder(next)
    )
  }

  return (
    <YStack gap={12} width="100%">
      <ReorderableList
        label="Playlist"
        items={tracks}
        getKey={(item) => item.id}
        getLabel={(item) => item.title}
        renderItem={(item, index) => <Text>{`${index + 1}. ${item.title}`}</Text>}
        value={order}
        onValueChange={accept}
      />
      <XStack gap={8} flexWrap="wrap">
        <Button disabled={!canUndo} onPress={() => history.perform('undo')}>
          Undo
        </Button>
        <Button disabled={!canRedo} onPress={() => history.perform('redo')}>
          Redo
        </Button>
      </XStack>
    </YStack>
  )
}
