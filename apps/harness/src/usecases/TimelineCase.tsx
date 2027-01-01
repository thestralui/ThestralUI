import { useState } from 'react'
import { Timeline } from 'thestralui/timeline'
import { YStack } from 'thestralui'
import { TimelineFixture } from '../families/TimelineFixture'

export function TimelineCase() {
  const [failed, setFailed] = useState(true)
  return (
    <YStack padding={16} gap={20} width="100%" maxWidth={460}>
      <TimelineFixture />
      <Timeline
        testID="retry"
        entries={[]}
        label="Replies"
        error={failed ? 'Unable to load replies' : undefined}
        emptyText="No replies"
        onRetry={() => setFailed(false)}
      />
    </YStack>
  )
}
