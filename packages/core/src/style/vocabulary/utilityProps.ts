import { getTokenCategoryName, propToTokenCategoryCode } from './token-categories'

export type StandardTokenCategory =
  | 'space'
  | 'size'
  | 'radius'
  | 'zIndex'
  | 'color'
  | 'fontFamily'
  | 'fontSize'
  | 'fontWeight'
  | 'lineHeight'
  | 'letterSpacing'

export type TokenCategory = StandardTokenCategory | (string & {})

export function getTokenCategory(prop: string): TokenCategory | null {
  return (getTokenCategoryName(propToTokenCategoryCode[prop]) as TokenCategory) || null
}

export const borderSideSuffix: Readonly<Record<string, readonly string[]>> =
  Object.freeze({
    t: ['Top'],
    r: ['Right'],
    b: ['Bottom'],
    l: ['Left'],
    x: ['Left', 'Right'],
    y: ['Top', 'Bottom'],
  })

export const radiusCornerProps: Readonly<Record<string, readonly string[]>> =
  Object.freeze({
    tl: ['borderTopLeftRadius'],
    tr: ['borderTopRightRadius'],
    bl: ['borderBottomLeftRadius'],
    br: ['borderBottomRightRadius'],
    t: ['borderTopLeftRadius', 'borderTopRightRadius'],
    b: ['borderBottomLeftRadius', 'borderBottomRightRadius'],
    l: ['borderTopLeftRadius', 'borderBottomLeftRadius'],
    r: ['borderTopRightRadius', 'borderBottomRightRadius'],
    ss: ['borderStartStartRadius'],
    se: ['borderStartEndRadius'],
    es: ['borderEndStartRadius'],
    ee: ['borderEndEndRadius'],
    s: ['borderStartStartRadius', 'borderEndStartRadius'],
    e: ['borderStartEndRadius', 'borderEndEndRadius'],
  })

export const sizeUtilityProps: readonly string[] = ['width', 'height']

export const insetAxisProps: Readonly<Record<string, readonly string[]>> = Object.freeze({
  x: ['left', 'right'],
  y: ['top', 'bottom'],
})

export const percentUtilityProps: ReadonlySet<string> = new Set([
  'opacity',
  'scale',
  'scaleX',
  'scaleY',
])
