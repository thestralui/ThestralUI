import { ChartFixture } from '../families/ChartFixture'
import { DemoFrame } from '../families/DemoFrame'

export function ChartCase() {
  return (
    <DemoFrame scrollTestID="display-scroll" maxWidth={480} gap={16}>
      <ChartFixture />
    </DemoFrame>
  )
}
