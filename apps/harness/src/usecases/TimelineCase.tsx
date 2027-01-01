import { useState } from 'react'
import { Timeline } from 'thestralui/timeline'
import { TimelineFixture } from '../families/TimelineFixture'
import { DemoFrame } from '../families/DemoFrame'

export function TimelineCase() {
  const [failed, setFailed] = useState(true)
  return (
    <DemoFrame scrollTestID="display-scroll" gap={20} maxWidth={460}>
      <TimelineFixture />
      <Timeline
        testID="retry"
        entries={[]}
        label="Replies"
        error={failed ? 'Unable to load replies' : undefined}
        emptyText="No replies"
        onRetry={() => setFailed(false)}
      />
    </DemoFrame>
  )
}
