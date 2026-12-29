import { useState } from 'react'
import {
  Progress as PackageProgress,
  ProgressFrame as PackageProgressFrame,
  ProgressIndicator as PackageProgressIndicator,
  ProgressIndicatorFrame as PackageProgressIndicatorFrame,
} from '@thestralui/ui/components/feedback/progress/index'
import {
  Progress as UiProgress,
  ProgressFrame as UiProgressFrame,
  ProgressIndicator as UiProgressIndicator,
  ProgressIndicatorFrame as UiProgressIndicatorFrame,
} from 'thestralui/unstyled'
import {
  Progress as BundleProgress,
  ProgressFrame as BundleProgressFrame,
  ProgressIndicator as BundleProgressIndicator,
  ProgressIndicatorFrame as BundleProgressIndicatorFrame,
  Button,
  Text,
  XStack,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Progress: PackageProgress,
    ProgressFrame: PackageProgressFrame,
    ProgressIndicator: PackageProgressIndicator,
    ProgressIndicatorFrame: PackageProgressIndicatorFrame,
  },
  {
    label: 'UI',
    Progress: UiProgress,
    ProgressFrame: UiProgressFrame,
    ProgressIndicator: UiProgressIndicator,
    ProgressIndicatorFrame: UiProgressIndicatorFrame,
  },
  {
    label: 'Bundle',
    Progress: BundleProgress,
    ProgressFrame: BundleProgressFrame,
    ProgressIndicator: BundleProgressIndicator,
    ProgressIndicatorFrame: BundleProgressIndicatorFrame,
  },
]

export function ProgressDemoFixture() {
  const [completed, setCompleted] = useState(1)
  return (
    <DemoVariants title="Course progress" variants={variants}>
      {({ Progress, ProgressFrame, ProgressIndicator, ProgressIndicatorFrame }) => (
        <YStack gap="3">
          <Text>{completed} of 4 lessons completed</Text>
          <Progress
            aria-label="Completed lessons"
            value={completed}
            max={4}
            bg="color-4"
            size="lg"
          >
            <ProgressIndicator bg="color" />
          </Progress>
          <XStack gap="2" aria-hidden>
            {[1, 2, 3, 4].map((lesson) => (
              <ProgressFrame
                key={lesson}
                flex={1}
                size="xs"
                bg="color-4"
                borderRadius="2"
              >
                {lesson <= completed && <ProgressIndicatorFrame bg="color" />}
              </ProgressFrame>
            ))}
          </XStack>
          <Button onPress={() => setCompleted(completed === 4 ? 0 : completed + 1)}>
            {completed === 4 ? 'Start over' : 'Finish lesson'}
          </Button>
        </YStack>
      )}
    </DemoVariants>
  )
}
