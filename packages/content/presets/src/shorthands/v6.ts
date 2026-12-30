// v6 = v4/v5 shorthands with the flat-value family and Tailwind-aligned names.
export const shorthands = {
  // text
  text: 'textAlign',

  // view
  b: 'bottom',
  bg: 'background',
  content: 'alignContent',
  grow: 'flexGrow',
  h: 'height',
  items: 'alignItems',
  justify: 'justifyContent',
  l: 'left',
  m: 'margin',
  maxH: 'maxHeight',
  maxW: 'maxWidth',
  mb: 'marginBottom',
  minH: 'minHeight',
  minW: 'minWidth',
  ml: 'marginLeft',
  mr: 'marginRight',
  mt: 'marginTop',
  mx: 'marginHorizontal',
  my: 'marginVertical',
  p: 'padding',
  pb: 'paddingBottom',
  pl: 'paddingLeft',
  pr: 'paddingRight',
  pt: 'paddingTop',
  px: 'paddingHorizontal',
  py: 'paddingVertical',
  r: 'right',
  rounded: 'borderRadius',
  select: 'userSelect',
  self: 'alignSelf',
  shrink: 'flexShrink',
  t: 'top',
  w: 'width',
  z: 'zIndex',
} as const
export type Shorthands = typeof shorthands
export type ShorthandKeys = keyof Shorthands
