/// <reference path="./styleq.d.ts" />
/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { styleq } from 'styleq'
import { localizeStyle } from 'styleq/transform-localize-style.js'
import type { GenericStyleProp } from '../types'
import { atomic, classic, inline } from './compiler'
import { createSheet } from './dom'
import { preprocess } from './preprocess'
import { validate } from './validate'

type Style = Record<string, unknown>
type CompilerStyle = Parameters<typeof atomic>[0]
type StyleProps = [string, Style | null]
type Options = { writingDirection: 'ltr' | 'rtl' }

const sheet = createSheet()
// Keep the original objects available to flatten and the ThestralUI host renderer.
const staticStyles = new WeakMap<object, ReturnType<typeof atomic>[0]>()

function create<const T extends { [K in keyof T]: object | null | undefined }>(
  styles: T
): T
function create(styles: Record<string, Style | null | undefined>) {
  for (const key of Object.keys(styles)) {
    const style = styles[key]
    if (style == null || style.$$css === true) continue

    const raw = key.indexOf('$raw')
    if (raw === -1 && process.env.NODE_ENV !== 'production') {
      validate(style)
      Object.freeze(style)
    }
    const [compiled, orderedRules] =
      raw === -1
        ? atomic(preprocess(style) as CompilerStyle)
        : classic(style as CompilerStyle, key.slice(0, raw))
    for (const [rules, order] of orderedRules) {
      for (const rule of rules) sheet.insert(rule, order)
    }
    staticStyles.set(style, compiled)
  }
  return styles
}

const absoluteFillObject = {
  position: 'absolute' as const,
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
}

const absoluteFill = create({ fill: { ...absoluteFillObject } }).fill

// The public web adapter exposes compose as a flattened object.
function compose(style1: unknown, style2: unknown): Style {
  return flatten(style1, style2)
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
  return { id: sheet.id, textContent: sheet.getTextContent() }
}

export function StyleSheet(
  styles: GenericStyleProp<object>,
  options?: Options
): StyleProps {
  const isRTL = options?.writingDirection === 'rtl'
  const resolve = styleq.factory({
    transform(style) {
      const compiled = staticStyles.get(style)
      return compiled ? localizeStyle(compiled, isRTL) : style
    },
  })
  // Resolve precedence before preprocessing so an explicit null clears an earlier rule.
  const [className, dynamic] = resolve(styles)
  return [
    className,
    dynamic == null ? null : inline(preprocess(dynamic) as CompilerStyle, isRTL),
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
