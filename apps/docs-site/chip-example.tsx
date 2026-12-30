import { useState } from 'react'
import { Chip, TagGroup } from '@thestralui/private-ui/chip'
import { Button, Paragraph, YStack } from 'thestralui'
import { mount } from './mount'

const topics = ['Design', 'Travel', 'Music']

function TopicFilters() {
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

mount(TopicFilters)
