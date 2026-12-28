// react-native spells its RTL-aware props the way a dropped CSS draft did
// (padding-start, border-end-color, border-top-start-radius, start/end). No
// browser implements those, so the rules generated for them were inert and the
// props did nothing on web. rename them onto the CSS logical properties that
// are RTL-aware in exactly the same way (#3099)
export function webStyleProperty(property: string) {
  let web = property
  if (property === 'writingDirection') web = 'direction'
  else if (property === 'start') web = 'insetInlineStart'
  else if (property === 'end') web = 'insetInlineEnd'
  else {
    const spacing = /^(padding|margin)(Horizontal|Vertical|Start|End)$/.exec(property)
    if (spacing) {
      const axis = spacing[2]
      web =
        spacing[1] +
        (axis === 'Vertical'
          ? 'Block'
          : axis === 'Horizontal'
            ? 'Inline'
            : 'Inline' + axis)
    } else if (/^border(Start|End)(Width|Style|Color)$/.test(property)) {
      web = 'borderInline' + property.slice(6)
    } else if (/^border(Top|Bottom)(Start|End)Radius$/.test(property)) {
      web = property.replace('Top', 'Start').replace('Bottom', 'End')
    }
  }
  return web
}

export function styleSlot(property: string) {
  if (property.startsWith('border'))
    return property.includes('Radius') ? 'borderRadius' : 'border'
  const group =
    /^(margin|padding|background|textDecoration|transition|overflow|inset)/.exec(property)
  if (group) return group[0]
  if (property.includes('flex')) return 'flex'
  return /^(top|right|bottom|left)$/.test(property) ? 'inset' : property
}
