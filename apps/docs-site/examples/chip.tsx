import { useState } from 'react'
import { Button, Chip, Paragraph, TagGroup, YStack } from 'thestralui'

export const summary = 'Filter the list by selecting or removing topics.'
export const variants =
  'Use multiple selection for independent filters or single selection for a choice of one.'
export const accessibility =
  'Arrow keys move between topics. Delete removes the focused topic, and each remove button has its own label.'

const topics = ['Design', 'Travel', 'Music']

export default function TopicFilters() {
  const [available, setAvailable] = useState(topics)
  const [selected, setSelected] = useState(['Travel'])

  return (
    <YStack gap="3">
      <TagGroup
        aria-label="Topics"
        type="multiple"
        value={selected}
        onValueChange={setSelected}
        onRemove={(topic) =>
          setAvailable((items) => items.filter((item) => item !== topic))
        }
      >
        {available.map((topic) => (
          <Chip key={topic} value={topic} removeLabel={`Remove ${topic}`}>
            {topic}
          </Chip>
        ))}
      </TagGroup>
      <Paragraph role="status">
        Selected topics: {selected.join(', ') || 'None'}
      </Paragraph>
      {available.length < topics.length && (
        <Button onPress={() => setAvailable(topics)}>Restore topics</Button>
      )}
    </YStack>
  )
}
