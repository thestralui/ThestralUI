/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { GenericStyleProp } from '../types'
import { inline } from './compiler/inline'
import { createSheet } from './dom'
import { preprocess } from './preprocess'

type Style = Record<string, unknown>
type StyleProps = [string, Style | null]
type Options = { writingDirection: 'ltr' | 'rtl' }

function create<const T extends { [K in keyof T]: object | null | undefined }>(
  styles: T
): T {
  return styles
}

const absoluteFillObject = {
  position: 'absolute' as const,
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
}

const absoluteFill = absoluteFillObject

// Keep compiled and inline entries separate until resolution applies precedence.
function compose<T, U>(style1: T, style2: U): T | U | [T, U] {
  if (style1 == null) return style2
  if (style2 == null) return style1
  return [style1, style2]
}

export function flatten<T extends object = Style>(
  style: GenericStyleProp<T>
): Partial<T> & Style
export function flatten(...styles: unknown[]): Style
export function flatten(...styles: unknown[]): Style {
  const result: Style = {}
  for (const style of styles.flat(Infinity)) {
    if (style != null && typeof style === 'object') Object.assign(result, style)
  }
  return result
}

function getSheet(): { id: string; textContent: string } {
  const sheet = createSheet()
  return { id: sheet.id, textContent: sheet.getTextContent() }
}

export function StyleSheet(
  styles: GenericStyleProp<object>,
  options?: Options
): StyleProps {
  const isRTL = options?.writingDirection === 'rtl'
  const classes = new Map<string, string>()
  const dynamic: Style = Object.create(null)
  const list: unknown[] = [styles]

  // A later property replaces either kind of style. Null clears the property.
  for (const style of list.flat(Infinity)) {
    if (style == null || typeof style !== 'object') continue
    const compiled = '$$css' in style && style.$$css === true
    for (const [key, value] of Object.entries(style)) {
      if (key === '$$css' || key === '$$css$localize' || value === undefined) continue
      classes.delete(key)
      if (compiled) {
        delete dynamic[key]
        const name = Array.isArray(value) ? value[isRTL ? 1 : 0] : value
        if (typeof name === 'string') classes.set(key, name)
      } else {
        dynamic[key] = value
      }
    }
  }

  const resolved = preprocess(dynamic)
  return [
    Array.from(classes.values()).join(' '),
    Object.keys(resolved).length ? inline(resolved, isRTL) : null,
  ]
}

StyleSheet.absoluteFill = absoluteFill
StyleSheet.absoluteFillObject = absoluteFillObject
StyleSheet.create = create
StyleSheet.compose = compose
StyleSheet.flatten = flatten
StyleSheet.getSheet = getSheet
// `hairlineWidth` is not implemented using screen density as browsers may
// round sub-pixel values down to `0`, causing the line not to be rendered.
StyleSheet.hairlineWidth = 1

export type IStyleSheet = typeof StyleSheet
