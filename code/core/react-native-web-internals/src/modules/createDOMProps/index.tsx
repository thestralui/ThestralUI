import { getCSSStylesAtomic, type StyleObject } from '@thestralui/web'
export type { StyleObject }
import { createDOMProps as convert } from './convert'
export { stylesFromProps } from './convert'

export function createDOMProps(elementType: any, props: any, options?: any) {
  return convert(elementType, props, options, getCSSStylesAtomic)
}
