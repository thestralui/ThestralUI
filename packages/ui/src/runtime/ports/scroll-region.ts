export let scrollRegion: <Style>(
  props: {
    style?: Style
    bounces?: boolean
    overScrollMode?: 'auto' | 'always' | 'never'
  },
  hasRegion: boolean,
  platform: string
) => {
  frame: Style | undefined
  scrollStyle: Style | undefined
  overScrollMode: 'never' | 'auto' | 'always' | undefined
}

export function bindScrollRegion(host: { scrollRegion: typeof scrollRegion }) {
  ;({ scrollRegion } = host)
}
