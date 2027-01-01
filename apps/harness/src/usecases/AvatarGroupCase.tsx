import { useState } from 'react'
import { YStack } from 'thestralui'
import { AvatarGroup } from 'thestralui/avatar-group'
import { AvatarGroupFixture } from '../families/AvatarGroupFixture'

export function AvatarGroupCase() {
  const [all, setAll] = useState(false)
  return (
    <YStack padding={16} gap={20} width="100%" maxWidth={460}>
      <AvatarGroupFixture />
      <AvatarGroup
        testID="members"
        native
        direction="rtl"
        locale="ar-EG"
        limit={all ? 2 : 1}
        people={[
          { id: 'noor', name: 'نور', initials: 'ن' },
          { id: 'ali', name: 'علي', initials: 'ع' },
        ]}
        more={() => 'عرض عضو آخر'}
        showAll={() => setAll(true)}
      />
    </YStack>
  )
}
