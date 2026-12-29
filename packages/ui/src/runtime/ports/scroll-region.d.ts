export function scrollRegion<Style>(
  props: {
    style?: Style
    bounces?: boolean
    overScrollMode?: 'auto' | 'always' | 'never'
  },
  hasRegion: boolean,
  platform: string
): {
  frame: Style | undefined
  scrollStyle: Style | undefined
  overScrollMode: 'never' | 'auto' | 'always' | undefined
}
