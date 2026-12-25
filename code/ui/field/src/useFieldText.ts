import type { RNTextProps } from '@thestralui/core'

export function useFieldText(
  _children: React.ReactNode,
  label: string | undefined,
  authored: string | undefined,
  onTextLayout: RNTextProps['onTextLayout']
) {
  return { text: label ?? authored, onTextLayout }
}
