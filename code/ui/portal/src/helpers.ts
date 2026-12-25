import { getTokenValue, type ViewProps } from '@thestralui/web'
import type { PortalProps } from './PortalProps'

export const getStackedZIndexProps = (propsIn: PortalProps) => {
  return {
    stackZIndex:
      propsIn.open === false ||
      propsIn.hidden ||
      propsIn.accessibilityElementsHidden ||
      propsIn.passThrough
        ? false
        : propsIn.stackZIndex,
    zIndex: resolveViewZIndex(propsIn.zIndex),
  }
}

export const resolveViewZIndex = (zIndex: ViewProps['zIndex']) => {
  return typeof zIndex === 'undefined'
    ? undefined
    : typeof zIndex === 'number'
      ? zIndex
      : getTokenValue(zIndex as any, 'zIndex')
}
