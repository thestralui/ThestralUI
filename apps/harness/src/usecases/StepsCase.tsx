import { Steps } from 'thestralui/steps'
import { YStack } from 'thestralui'
import { StepsFixture } from '../families/StepsFixture'

export function StepsCase() {
  return (
    <YStack width="100%" maxWidth={480} padding={16} gap={16}>
      <StepsFixture />
      <Steps
        testID="empty"
        entries={[]}
        completed={0}
        label="Returns"
        emptyText="No returns"
      />
      <Steps
        testID="steps-rtl"
        entries={[{ id: 'one', title: 'التسليم', detail: 'في الطريق' }]}
        completed={0}
        label="الطلب"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        currentLabel="الحالية"
      />
    </YStack>
  )
}
