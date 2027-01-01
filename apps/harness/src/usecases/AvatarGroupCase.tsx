import { useState } from 'react'
import { AvatarGroup } from 'thestralui/avatar-group'
import { AvatarGroupFixture } from '../families/AvatarGroupFixture'
import { DemoFrame } from '../families/DemoFrame'

export function AvatarGroupCase() {
  const [all, setAll] = useState(false)
  return (
    <DemoFrame scrollTestID="display-scroll" gap={20} maxWidth={460}>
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
    </DemoFrame>
  )
}
