export function fixStyles(
  style: Record<string, any>,
  isWeb: boolean,
  normalizeShadow: (style: Record<string, any>) => object
) {
  if (
    style.shadowRadius != null ||
    style.shadowColor ||
    style.shadowOpacity != null ||
    style.shadowOffset
  ) {
    Object.assign(style, normalizeShadow(style))
  }

  // ensure border style set by default to solid
  for (const key in borderDefaults) {
    if (key in style) {
      style[isWeb ? borderDefaults[key] : 'borderStyle'] ||= 'solid'
    }
  }
}

// native doesn't support specific border edge style
const borderDefaults: Record<string, string> = {
  borderWidth: 'borderStyle',
  borderBottomWidth: 'borderBottomStyle',
  borderTopWidth: 'borderTopStyle',
  borderLeftWidth: 'borderLeftStyle',
  borderRightWidth: 'borderRightStyle',
  borderBlockWidth: 'borderBlockStyle',
  borderBlockStartWidth: 'borderBlockStartStyle',
  borderBlockEndWidth: 'borderBlockEndStyle',
  borderInlineWidth: 'borderInlineStyle',
  borderInlineStartWidth: 'borderInlineStartStyle',
  borderInlineEndWidth: 'borderInlineEndStyle',
}
