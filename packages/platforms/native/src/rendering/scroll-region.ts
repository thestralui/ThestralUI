export function scrollRegion<Style>(
  {
    style: styleProp,
    bounces,
    overScrollMode,
  }: {
    style?: Style
    bounces?: boolean
    overScrollMode?: 'auto' | 'always' | 'never'
  },
  hasRegion: boolean,
  platform: string
) {
  // Android's edge stretch can intercept successive taps even after the
  // scroll offset has settled. Honor the same opt-out as iOS.
  if (overScrollMode == null && platform === 'android' && bounces === false) {
    overScrollMode = 'never'
  }
  // The outer region receives native reader-focus events from the scroll
  // pane. Keep parent-facing dimensions and margins on that region only.
  let frame: Style | undefined
  let scrollStyle = styleProp
  if (hasRegion) {
    const layout: Record<string, unknown> = { flexGrow: 1, flexShrink: 1 }
    const pane: Record<string, unknown> = {}
    const style = Object.assign({}, ...([styleProp] as unknown[]).flat(Infinity))
    for (const key in style) {
      const owner =
        /^(flex|alignSelf|margin|width|height|minWidth|maxWidth|minHeight|maxHeight|position|inset|top|bottom|left|right|start|end|zIndex)/.test(
          key
        )
          ? layout
          : pane
      owner[key] = style[key]
    }
    // Keep the scroll pane bounded inside the region as well. A short
    // menu must be able to opt out of the default growing scroll viewport.
    if (style.flexGrow != null) pane.flexGrow = style.flexGrow
    if (style.flexShrink != null) pane.flexShrink = style.flexShrink
    frame = layout as Style
    scrollStyle = pane as Style
  }
  return { frame, scrollStyle, overScrollMode }
}
