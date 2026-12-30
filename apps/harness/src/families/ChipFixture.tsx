import { Chip, TagGroup } from '@thestralui/private-ui/chip'
import { Check } from 'thestralui/icons'
import { useState } from 'react'
import { Theme, YStack } from 'thestralui'

export function ChipFixture() {
  const [topics, setTopics] = useState(['Design', 'Research', 'Writing', 'Archived'])
  return (
    <YStack gap="4" items="flex-start">
      <Chip size="lg" icon={<Check size={18} />}>
        Reviewed
      </Chip>
      <TagGroup
        aria-label="Topics"
        defaultValue={['Design']}
        width={240}
        onRemove={(topic) =>
          setTopics((current) => current.filter((item) => item !== topic))
        }
      >
        {topics.map((topic) => (
          <Chip key={topic} value={topic} disabled={topic === 'Archived'}>
            {topic}
          </Chip>
        ))}
      </TagGroup>
      <Theme name="brand">
        <TagGroup
          aria-label="Priority"
          type="single"
          defaultValue="Normal"
          dir="rtl"
          size="sm"
        >
          {['Normal', 'High'].map((priority) => (
            <Chip key={priority} value={priority}>
              {priority}
            </Chip>
          ))}
        </TagGroup>
      </Theme>
    </YStack>
  )
}
