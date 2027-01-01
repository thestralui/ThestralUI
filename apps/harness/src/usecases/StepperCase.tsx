import { isWeb } from 'thestralui/styling'
import { StepperFixture } from '../families/StepperFixture'
import { DemoFrame } from '../families/DemoFrame'
import { Stepper } from 'thestralui/stepper'

export function StepperCase() {
  return (
    <DemoFrame
      scrollTestID={isWeb ? undefined : 'choice-scroll'}
      maxWidth="100%"
      padding={16}
      gap={24}
    >
      <StepperFixture />
      <Stepper
        testID="rtl"
        label="الوزن"
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        defaultValue={2.5}
        step={0.1}
        native={false}
      />
    </DemoFrame>
  )
}
