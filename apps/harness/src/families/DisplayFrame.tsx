import type { ComponentProps } from 'react'
import { ScrollView } from 'thestralui'
import { DemoFrame } from './DemoFrame'

export function DisplayFrame({
  testID = 'display-scroll',
  ...props
}: ComponentProps<typeof DemoFrame> & { testID?: string }) {
  return (
    <ScrollView testID={testID} keyboardShouldPersistTaps="handled" width="100%" flex={1}>
      <DemoFrame {...props} />
    </ScrollView>
  )
}
