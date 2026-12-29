import { Text } from '../../../styling/types/native-view'
import type { SelectableTextProps } from './selectable-text.types'

export function SelectableText(props: SelectableTextProps) {
  return <Text {...props} userSelect="text" />
}
