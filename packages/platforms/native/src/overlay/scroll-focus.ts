import { createElement, type ComponentType } from 'react'

export function scrollFocus<ViewProps extends object, SectionReaderProps extends object>(
  android: boolean,
  View: ComponentType<ViewProps>,
  controlHost: <Props extends object>(
    control: 'ScrollFocusRegion' | 'ReaderRevealGroup'
  ) => ComponentType<Props> | null,
  round: (height: number) => number
) {
  // Fabric subtracts rounded screen edges to report a height. Moving an
  // unchanged row can change its last few float bits. Keep all dimensions
  // involved in an Android media reveal on the same physical pixel grid.
  function mediaLayoutHeight(height: number) {
    return android ? round(height) : height
  }

  const ScrollFocusRegion: typeof View = android
    ? (function ScrollFocusRegion(props: ViewProps) {
        const Region = controlHost<ViewProps>('ScrollFocusRegion')
        return Region ? createElement(Region, props) : null
      } as typeof View)
    : View
  const SectionReaderGroup: ComponentType<SectionReaderProps> | undefined = android
    ? function SectionReaderGroup(props) {
        const Region = controlHost<SectionReaderProps>('ReaderRevealGroup')
        return Region ? createElement(Region, props) : null
      }
    : undefined

  return { mediaLayoutHeight, ScrollFocusRegion, SectionReaderGroup }
}
