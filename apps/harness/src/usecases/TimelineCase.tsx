import { useState } from 'react'
import { Timeline } from 'thestralui/timeline'
import { TimelineFixture } from '../families/TimelineFixture'
import { DisplayFrame } from '../families/DisplayFrame'

export function TimelineCase() {
  const [failed, setFailed] = useState(true)
  return (
    <DisplayFrame gap={20} maxWidth={460}>
      <TimelineFixture />
      <Timeline
        testID="retry"
        entries={[]}
        label="Replies"
        error={failed ? 'Unable to load replies' : undefined}
        emptyText="No replies"
        onRetry={() => setFailed(false)}
      />
    </DisplayFrame>
  )
}
