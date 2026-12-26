/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { createReactDOMStyle } from './createReactDOMStyle'

type Style = Record<string, unknown>

// Keep the atomic compiler and its rule cache off the inline path. Both
// compilers share these tables, built only when a style needs resolving.
let properties: ReturnType<typeof createLogicalProperties> | undefined

export function getLogicalProperties() {
  return (properties ??= createLogicalProperties())
}

function createLogicalProperties() {
  const borderTopLeftRadius = 'borderTopLeftRadius'
  const borderTopRightRadius = 'borderTopRightRadius'
  const borderBottomLeftRadius = 'borderBottomLeftRadius'
  const borderBottomRightRadius = 'borderBottomRightRadius'
  const borderLeftColor = 'borderLeftColor'
  const borderLeftStyle = 'borderLeftStyle'
  const borderLeftWidth = 'borderLeftWidth'
  const borderRightColor = 'borderRightColor'
  const borderRightStyle = 'borderRightStyle'
  const borderRightWidth = 'borderRightWidth'
  const right = 'right'
  const marginLeft = 'marginLeft'
  const marginRight = 'marginRight'
  const paddingLeft = 'paddingLeft'
  const paddingRight = 'paddingRight'
  const left = 'left'

  // Map of LTR property names to their BiDi equivalent.
  const PROPERTIES_FLIP: {
    [K in string]: string
  } = {
    [borderTopLeftRadius]: borderTopRightRadius,
    [borderTopRightRadius]: borderTopLeftRadius,
    [borderBottomLeftRadius]: borderBottomRightRadius,
    [borderBottomRightRadius]: borderBottomLeftRadius,
    [borderLeftColor]: borderRightColor,
    [borderLeftStyle]: borderRightStyle,
    [borderLeftWidth]: borderRightWidth,
    [borderRightColor]: borderLeftColor,
    [borderRightStyle]: borderLeftStyle,
    [borderRightWidth]: borderLeftWidth,
    [left]: right,
    [marginLeft]: marginRight,
    [marginRight]: marginLeft,
    [paddingLeft]: paddingRight,
    [paddingRight]: paddingLeft,
    [right]: left,
  }

  // Map of I18N property names to their LTR equivalent.
  const PROPERTIES_I18N: {
    [K in string]: string
  } = {
    borderTopStartRadius: borderTopLeftRadius,
    borderTopEndRadius: borderTopRightRadius,
    borderBottomStartRadius: borderBottomLeftRadius,
    borderBottomEndRadius: borderBottomRightRadius,
    borderStartColor: borderLeftColor,
    borderStartStyle: borderLeftStyle,
    borderStartWidth: borderLeftWidth,
    borderEndColor: borderRightColor,
    borderEndStyle: borderRightStyle,
    borderEndWidth: borderRightWidth,
    end: right,
    marginStart: marginLeft,
    marginEnd: marginRight,
    paddingStart: paddingLeft,
    paddingEnd: paddingRight,
    start: left,
  }

  const PROPERTIES_VALUE = ['clear', 'float', 'textAlign']

  return { PROPERTIES_FLIP, PROPERTIES_I18N, PROPERTIES_VALUE }
}

/**
 * Compile simple style object to inline DOM styles.
 * No support for 'animationKeyframes', 'placeholderTextColor', 'scrollbarWidth', or 'pointerEvents'.
 */
export function inline(style: Style, isRTL?: boolean): Style {
  const { PROPERTIES_FLIP, PROPERTIES_I18N, PROPERTIES_VALUE } = getLogicalProperties()
  const frozenProps: Record<string, boolean> = {}
  const nextStyle: Style = {}

  for (const originalProp in style) {
    const originalValue = style[originalProp]
    let prop = originalProp
    let value = originalValue

    if (originalValue == null) {
      continue
    }

    // BiDi flip values
    if (PROPERTIES_VALUE.indexOf(originalProp) > -1) {
      if (originalValue === 'start') {
        value = isRTL ? 'right' : 'left'
      } else if (originalValue === 'end') {
        value = isRTL ? 'left' : 'right'
      }
    }
    // BiDi flip properties
    const propPolyfill = PROPERTIES_I18N[originalProp]
    if (propPolyfill != null) {
      prop = isRTL ? PROPERTIES_FLIP[propPolyfill] : propPolyfill
    }
    // BiDi flip transitionProperty value
    if (originalProp === 'transitionProperty') {
      const localize = (val: unknown) => {
        const name = typeof val === 'string' && PROPERTIES_I18N[val]
        return name ? (isRTL ? PROPERTIES_FLIP[name] : name) : val
      }
      value = Array.isArray(originalValue)
        ? originalValue.map(localize)
        : localize(originalValue)
    }

    // Create finalized style
    if (!frozenProps[prop]) {
      nextStyle[prop] = value
    }

    if (originalProp in PROPERTIES_I18N) {
      frozenProps[prop] = true
    }
  }

  return createReactDOMStyle(nextStyle, true)
}
