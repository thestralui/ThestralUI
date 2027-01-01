import { ChartFixture } from '../families/ChartFixture'
import { DisplayFrame } from '../families/DisplayFrame'

export function ChartCase() {
  return (
    <DisplayFrame maxWidth={480} gap={16}>
      <ChartFixture />
    </DisplayFrame>
  )
}
