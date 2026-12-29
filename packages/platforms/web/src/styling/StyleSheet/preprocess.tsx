/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import type { ShadowStyles } from '../../rendering/dom/styleTypes'
import { normalizeColor } from './compiler/normalizeColor'
import { normalizeValueWithProperty } from './compiler/normalizeValueWithProperty'

type BoxShadowStyle = {
  shadowColor?: string | number | null
  shadowOffset?: ShadowStyles['shadowOffset'] | null
  shadowOpacity?: number
  shadowRadius?: ShadowStyles['shadowRadius']
}

type TextShadowStyle = {
  textShadowColor?: BoxShadowStyle['shadowColor']
  textShadowOffset?: BoxShadowStyle['shadowOffset']
  textShadowRadius?: BoxShadowStyle['shadowRadius']
}

type CSSShadows = { boxShadow?: string; textShadow?: string }
type Style = Record<string, unknown> &
  BoxShadowStyle &
  TextShadowStyle & {
    boxShadow?: string | null
    textShadow?: string | null
  }

// Nullish values are dropped. Native shadow properties become CSS strings.
type ProcessedStyle<T> = Partial<
  Omit<T, keyof BoxShadowStyle | keyof TextShadowStyle | keyof CSSShadows>
> &
  CSSShadows

const emptyObject: Style = {}

/**
 * Shadows
 */

const defaultOffset = { height: 0, width: 0 }

export const createBoxShadowValue = (style: BoxShadowStyle): void | string => {
  const { shadowColor, shadowOffset, shadowOpacity, shadowRadius } = style
  const { height, width } = shadowOffset || defaultOffset
  const offsetX = normalizeValueWithProperty(width)
  const offsetY = normalizeValueWithProperty(height)
  const blurRadius = normalizeValueWithProperty(shadowRadius || 0)
  const color = normalizeColor(shadowColor || 'black', shadowOpacity)
  if (color != null && offsetX != null && offsetY != null && blurRadius != null) {
    return `${offsetX} ${offsetY} ${blurRadius} ${color}`
  }
}

export const createTextShadowValue = (style: TextShadowStyle): void | string => {
  const { textShadowColor, textShadowOffset, textShadowRadius } = style
  const { height, width } = textShadowOffset || defaultOffset
  const radius = textShadowRadius || 0
  const offsetX = normalizeValueWithProperty(width)
  const offsetY = normalizeValueWithProperty(height)
  const blurRadius = normalizeValueWithProperty(radius)
  const color = normalizeValueWithProperty(textShadowColor, 'textShadowColor')

  if (
    color &&
    (height !== 0 || width !== 0 || radius !== 0) &&
    offsetX != null &&
    offsetY != null &&
    blurRadius != null
  ) {
    return `${offsetX} ${offsetY} ${blurRadius} ${color}`
  }
}

/**
 * Preprocess styles
 */
export const preprocess = <T extends Style>(originalStyle: T): ProcessedStyle<T> => {
  const style: Style = originalStyle || emptyObject
  const nextStyle: Record<string, unknown> & CSSShadows = {}

  for (const originalProp in style) {
    const originalValue = style[originalProp]
    let prop = originalProp
    let value = originalValue

    if (originalValue == null) {
      continue
    }

    // Convert shadow styles
    if (
      prop === 'shadowColor' ||
      prop === 'shadowOffset' ||
      prop === 'shadowOpacity' ||
      prop === 'shadowRadius'
    ) {
      const boxShadowValue = createBoxShadowValue(style)
      if (boxShadowValue != null && nextStyle.boxShadow == null) {
        const { boxShadow } = style
        prop = 'boxShadow'
        value = boxShadow ? `${boxShadow}, ${boxShadowValue}` : boxShadowValue
      } else {
        continue
      }
    }

    // Convert text shadow styles
    if (
      prop === 'textShadowColor' ||
      prop === 'textShadowOffset' ||
      prop === 'textShadowRadius'
    ) {
      const textShadowValue = createTextShadowValue(style)
      if (textShadowValue != null && nextStyle.textShadow == null) {
        const { textShadow } = style
        prop = 'textShadow'
        value = textShadow ? `${textShadow}, ${textShadowValue}` : textShadowValue
      } else {
        continue
      }
    }

    nextStyle[prop] = value
  }

  // The dynamic keys above retain their input values except for the two shadow groups.
  return nextStyle as ProcessedStyle<T>
}

export const processStyle = preprocess
