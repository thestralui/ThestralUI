import { Timeline } from 'thestralui/timeline'
import { YStack } from 'thestralui'

const entries = [
  {
    id: 'review',
    title: 'Review complete',
    detail: 'Approved by Isha',
    at: new Date(2026, 6, 10, 10),
  },
  {
    id: 'publish',
    title: 'Published',
    detail: 'Shared with everyone in the workspace',
    at: new Date(2026, 6, 10, 14),
  },
]

export function TimelineFixture() {
  return (
    <YStack gap={20}>
      <Timeline
        testID="events"
        label="Updates"
        native={false}
        entries={entries}
        locale="en-GB"
      />
      <Timeline
        testID="history"
        label="السجل"
        native
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        entries={[
          { id: 'record', title: 'نُشر', detail: 'مراجعة Team A', at: entries[1]!.at },
        ]}
      />
    </YStack>
  )
}
