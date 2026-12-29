import type { SystemSegmentedControlProps } from './system-segmented-control.types'
import { ChoiceInput } from '../input/input-controls.native'
export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  return <ChoiceInput kind="segments" props={props} />
}
