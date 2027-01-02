import { Steps } from 'thestralui/steps'
import { StepsFixture } from '../families/StepsFixture'
import { DemoFrame } from '../families/DemoFrame'

export function StepsCase() {
  return (
    <DemoFrame scrollTestID="display-scroll" maxWidth={480} gap={16}>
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
    </DemoFrame>
  )
}
