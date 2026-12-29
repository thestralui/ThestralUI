import { Dimensions, PixelRatio } from 'react-native'
import {
  type UnitContext,
  isDynamicUnitValue,
  resolveLength,
} from '../../../../core/src/style/to-native/units'
export {
  type UnitContext,
  isDynamicUnitValue,
  resolveSingleUnit,
  resolveClamp,
} from '../../../../core/src/style/to-native/units'

function getUnitContext(key: string, styleState?: any): UnitContext {
  const window = Dimensions.get('window')
  const fontScale =
    typeof PixelRatio !== 'undefined' && PixelRatio.getFontScale
      ? PixelRatio.getFontScale()
      : 1
  const remBaseFontSize = styleState?.conf?.settings?.remBaseFontSize ?? 16
  const isFontSizeProp = key === 'fontSize'
  // A dependent length may precede fontSize in the prop list. Resolve the
  // local size first. An em on fontSize itself refers to the parent.
  const parentSize = styleState?.context?.parentFontSize ?? remBaseFontSize
  const declared = styleState?.props?.fontSize
  const resolved = styleState?.style?.fontSize
  const elementFontSize = isFontSizeProp
    ? parentSize
    : typeof declared === 'number'
      ? declared
      : typeof resolved === 'number'
        ? resolved
        : typeof declared === 'string' && isDynamicUnitValue(declared)
          ? resolveNativeUnits('fontSize', declared, styleState)
          : parentSize

  // Look up container layout from group context or component state
  const groupContext = styleState?.flatGroupContext
  const groupEntry = groupContext?.['@']
  const groupLayout =
    groupEntry?.state?.layout || styleState?.componentState?.group?.['@']?.layout

  let containerWidth = groupLayout?.width
  let containerHeight = groupLayout?.height

  // First-frame seed if unmeasured
  if (!Number.isFinite(containerWidth)) {
    const maxWidth =
      typeof styleState?.style?.maxWidth === 'number'
        ? styleState.style.maxWidth
        : undefined
    containerWidth = Math.min(window.width, maxWidth ?? Infinity)
  }

  if (!Number.isFinite(containerHeight)) {
    containerHeight = window.height
  }

  return {
    windowWidth: window.width,
    windowHeight: window.height,
    fontScale,
    remBaseFontSize,
    containerWidth,
    containerHeight,
    percentageBase: /^(?:height|minHeight|maxHeight|top|bottom|translateY)$/.test(key)
      ? containerHeight
      : containerWidth,
    elementFontSize,
    isFontSizeProp,
  }
}

export function resolveNativeUnits(key: string, value: any, styleState?: any): any {
  if (typeof value !== 'string') return value

  const trimmed = value.trim()
  if (!isDynamicUnitValue(trimmed)) {
    return value
  }

  return resolveLength(trimmed, getUnitContext(key, styleState))
}
