import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import React from 'react'
import { useWindowStyles, useLocalInsets } from './useWindowStyles'
import {
  getSplitStyles,
  windowDependentStyles,
  type StyleSplitter,
} from '../helpers/getSplitStyles'
import { insertStyleRules } from '../helpers/insertStyleRule'
import { useNativePressSemantics } from './useNativePressSemantics'

// on native no need to insert any css
const useInsertEffectCompat = isWeb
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
  useWindowStyles(!!res && windowDependentStyles.has(res))
  useNativePressSemantics(res?.viewProps, b, e.disabled)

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

  if (
    process.env.THESTRALUI_RUNTIME !== 'island' &&
    process.env.THESTRALUI_TARGET !== 'native'
  ) {
    useInsertEffectCompat(() => {
      if (res) {
        insertStyleRules(res.rulesToInsert)
      }
    }, [res?.rulesToInsert])
  }

  return res
}
