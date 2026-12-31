import { isWeb, useIsomorphicLayoutEffect } from '../runtime/environment'
import React from 'react'
import { useWindowStyles, useLocalInsets } from '../runtime/ports/useWindowStyles'
import {
  getSplitStyles,
  windowDependentStyles,
  type StyleSplitter,
} from './getSplitStyles'
import { insertStyleRules } from '../runtime/ports/styleOutput'
import { useNativePressSemantics } from './state/useNativePressSemantics'

// on native no need to insert any css
const useInsertEffectCompat =
  isWeb &&
  process.env.THESTRALUI_RUNTIME !== 'island' &&
  process.env.THESTRALUI_TARGET !== 'native'
    ? React.useInsertionEffect || useIsomorphicLayoutEffect
    : () => {}

// perf: ...args a bit expensive on native
export const useSplitStyles: StyleSplitter = (
  a,
  b,
  c,
  d,
  e,
  f,
  g,
  h,
  i,
  j,
  k,
  l,
  m,
  n
) => {
  'use no memo'

  // React.use reads the nearest context only if a safe declaration actually
  // requests it. Replaying the split would also replay getters and variants.
  const context =
    process.env.THESTRALUI_TARGET === 'native' && h && !h.insets
      ? Object.create(h, { insets: { get: useLocalInsets } })
      : h
  const res = getSplitStyles(a, b, c, d, e, f, g, context, i, j, k, l, m, n)
  if (res?.usesSafeArea && context?.insets) res.usesSafeArea = undefined
  const useWindow =
    process.env.THESTRALUI_TARGET === 'native' ? useWindowStyles : undefined
  const usePress =
    process.env.THESTRALUI_TARGET === 'native' ? useNativePressSemantics : undefined
  useWindow?.(!!res && windowDependentStyles.has(res))
  usePress?.(res?.viewProps, b, e.disabled)

  if (process.env.THESTRALUI_TARGET === 'native' && res) {
    const staticConfig = b
    if (!staticConfig.isHOC) {
      const { viewProps } = res
      if (a.disabled === true) viewProps['aria-disabled'] = true
      // Native hosts need the enabled transition as well as the initial disabled state.
      else if (a.disabled === false)
        viewProps['aria-disabled'] ??= a.accessibilityState?.disabled ?? false
      if (viewProps['aria-modal'] != null)
        viewProps.accessibilityViewIsModal = viewProps['aria-modal']
    }
  }

  const rules = res?.rulesToInsert
  useInsertEffectCompat(() => {
    if (rules) insertStyleRules(rules)
  }, [rules])

  return res
}
