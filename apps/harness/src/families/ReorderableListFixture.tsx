import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { ReorderableList } from 'thestralui/reorderable-list'

const tracks = [
  { id: 'north', title: 'Northern Lights' },
  { id: 'west', title: 'Westbound' },
  { id: 'east', title: 'East of Home' },
]

export function ReorderableListFixture() {
  const [moves, setMoves] = useState(0)
  const [order, setOrder] = useState<readonly string[]>(() =>
    tracks.map((item) => item.id)
  )
  return (
    <YStack gap={8}>
      <Field name="playlist" gap={8}>
        <Field.Label>Playlist</Field.Label>
        <ReorderableList
          testID="mix"
          label="Playlist"
          native={false}
          items={tracks}
          getKey={(item) => item.id}
          getLabel={(item) => item.title}
          renderItem={(item, index) => (
            <Text testID={'mix-title-' + item.id}>{`${index + 1}. ${item.title}`}</Text>
          )}
          value={order}
          onValueChange={setOrder}
          onMove={() => setMoves((count) => count + 1)}
        />
      </Field>
      <Text testID="mix-summary">{`Moves ${moves} · ${order.join(', ')}`}</Text>
    </YStack>
  )
}
