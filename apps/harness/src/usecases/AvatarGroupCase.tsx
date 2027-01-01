import { useState } from 'react'
import { AvatarGroup } from 'thestralui/avatar-group'
import { AvatarGroupFixture } from '../families/AvatarGroupFixture'
import { DisplayFrame } from '../families/DisplayFrame'

export function AvatarGroupCase() {
  const [all, setAll] = useState(false)
  return (
    <DisplayFrame gap={20} maxWidth={460}>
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
    </DisplayFrame>
  )
}
