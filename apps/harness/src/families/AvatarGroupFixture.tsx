import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { AvatarGroup } from 'thestralui/avatar-group'

export const people = [
  { id: 'maya', name: 'Maya Lee', initials: 'ML', uri: 'data:image/png;base64,AA==' },
  { id: 'omar', name: 'Omar Sayed', initials: 'OS' },
  { id: 'nia', name: 'Nia Roy', initials: 'NR' },
  { id: 'luc', name: 'Luc Dubois', initials: 'LD' },
  { id: 'sam', name: 'Sam Jones', initials: 'SJ' },
]

export function AvatarGroupFixture() {
  const [limit, setLimit] = useState(3)
  return (
    <YStack gap={12}>
      <Text>Reviewers</Text>
      <AvatarGroup
        testID="team"
        native={false}
        people={people}
        limit={limit}
        showAll={() => setLimit(people.length)}
      />
      <Text>Contributors</Text>
      <AvatarGroup
        testID="crew"
        native
        people={people}
        limit={2}
        disabled
        showAll={() => setLimit(1)}
      />
    </YStack>
  )
}
