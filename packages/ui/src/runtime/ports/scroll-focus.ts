import type { ComponentType, FunctionComponent } from 'react'

export let scrollFocus: <ViewProps extends object, SectionReaderProps extends object>(
  android: boolean,
  View: ComponentType<ViewProps>,
  controlHost: <Props extends object>(
    control: 'ScrollFocusRegion' | 'ReaderRevealGroup'
  ) => ComponentType<Props> | null,
  round: (height: number) => number
) => {
  mediaLayoutHeight: (height: number) => number
  ScrollFocusRegion: ComponentType<ViewProps>
  SectionReaderGroup: FunctionComponent<SectionReaderProps> | undefined
}

export function bindScrollFocus(host: { scrollFocus: typeof scrollFocus }) {
  ;({ scrollFocus } = host)
}
