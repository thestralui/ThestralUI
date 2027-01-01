import { StepperFixture } from '../families/StepperFixture'
import { YStack } from 'thestralui'
import { Stepper } from 'thestralui/stepper'

export function StepperCase() {
  return (
    <YStack padding={16} gap={24}>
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
    </YStack>
  )
}
