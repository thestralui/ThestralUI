import type { RNTextProps } from '../../../styling/types/RNExclusiveTypes'

export function useFieldText(
  _children: React.ReactNode,
  label: string | undefined,
  authored: string | undefined,
  onTextLayout: RNTextProps['onTextLayout']
) {
  return { text: label ?? authored, onTextLayout }
}

// Web uses the Field.Error live region.
export function useErrorAnnouncement(_message?: string) {}
