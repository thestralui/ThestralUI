import { Text } from '@thestralui/core'
import type { SelectableTextProps } from './interactionTypes'

export function SelectableText(props: SelectableTextProps) {
  return <Text {...props} userSelect="text" />
}
