import React from 'react'

import type { StaticConfig } from './types/types'
import { isThestralUIComponent } from './isThestralUIComponent'

export const isThestralUIElement = (
  child: any
): child is React.ReactElement<any> & { type: { staticConfig: StaticConfig } } => {
  return React.isValidElement(child) && isThestralUIComponent(child.type)
}
