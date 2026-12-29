import { getCSSStylesAtomic, type StyleObject } from '../styling/index'
export type { StyleObject }
import { createDOMProps as convert } from '@thestralui/web/rendering/dom/modules/createDOMProps/index'
export { stylesFromProps } from '@thestralui/web/rendering/dom/modules/createDOMProps/index'

export function createDOMProps(elementType: any, props: any, options?: any) {
  return convert(elementType, props, options, getCSSStylesAtomic)
}
