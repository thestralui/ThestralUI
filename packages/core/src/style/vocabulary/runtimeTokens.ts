export type StyleTokenCategory = 'size' | 'space' | 'radius' | 'zIndex' | 'fontSize'
export type RuntimeTokenCategory =
  | StyleTokenCategory
  | 'color'
  | 'font'
  | 'fontFamily'
  | (string & {})

export function getTokenCategoryForProperty(
  property: string
): RuntimeTokenCategory | undefined {
  if (property === 'fontFamily') return 'fontFamily'
  if (
    property === 'fontSize' ||
    property === 'fontWeight' ||
    property === 'lineHeight' ||
    property === 'letterSpacing'
  ) {
    return 'font'
  }
  if (property === 'zIndex') return 'zIndex'
  if (
    property === 'color' ||
    property === 'fill' ||
    property === 'stroke' ||
    property.endsWith('Color')
  )
    return 'color'
  if (property.endsWith('Radius')) {
    return property === 'shadowRadius' ? 'size' : 'radius'
  }
  if (
    /^(?:width|height|(?:min|max)(?:Width|Height))$/.test(property) ||
    property.endsWith('BlockSize') ||
    property.endsWith('InlineSize') ||
    property === 'blockSize' ||
    property === 'inlineSize' ||
    property === 'flexBasis'
  ) {
    return 'size'
  }
  if (
    property === 'x' ||
    property === 'y' ||
    property === 'top' ||
    property === 'right' ||
    property === 'bottom' ||
    property === 'left' ||
    property === 'outlineOffset' ||
    property === 'gap' ||
    property.endsWith('Gap') ||
    property.startsWith('margin') ||
    property.startsWith('padding') ||
    property.startsWith('inset') ||
    ((property.startsWith('border') || property === 'outlineWidth') &&
      property.endsWith('Width'))
  ) {
    return 'space'
  }
}

// Every border side width reads the one borderWidth group, as CSS does.
export function configuredTokenCategory(
  config: { tokensParsed: Readonly<Record<string, unknown>> },
  property: string
): RuntimeTokenCategory | undefined {
  return config.tokensParsed[property]
    ? property
    : config.tokensParsed.borderWidth &&
        property.startsWith('border') &&
        property.endsWith('Width')
      ? 'borderWidth'
      : getTokenCategoryForProperty(property)
}
