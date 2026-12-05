import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import React from 'react'
import { getSplitStyles, type StyleSplitter } from '../helpers/getSplitStyles'
import { insertStyleRules } from '../helpers/insertStyleRule'
import { hooks } from '../setupHooks'
import type { GetStyleResult, StaticConfig } from '../types'

// on native no need to insert any css
const useInsertEffectCompat = isWeb
  ? React.useInsertionEffect || useIsomorphicLayoutEffect
  : () => {}

function setNativePressRole(
  viewProps: GetStyleResult['viewProps'],
  component: StaticConfig['Component']
) {
  if (
    !(viewProps.onPress || viewProps.onLongPress) ||
    viewProps.accessible === false ||
    (viewProps.role ?? viewProps.accessibilityRole)
  )
    return

  const slot = viewProps.asChild ? viewProps.children : undefined
  if (
    slot?.props?.accessible === false ||
    slot?.props?.role ||
    slot?.props?.accessibilityRole
  )
    return
  const host = viewProps.asChild ? slot?.type : component
  if (host) {
    const views = hooks.getBaseViews?.()
    if (host !== views?.View && host !== views?.Text && host !== views?.Pressable) return
  }

  // The native button delegate can derive the name from rendered child text.
  viewProps.accessibilityRole = 'button'
}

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

  const res = getSplitStyles(a, b, c, d, e, f, g, h, i, j, k, l, m, n)

  if (process.env.THESTRALUI_TARGET === 'native' && res) {
    const staticConfig = b
    if (!staticConfig.isHOC) setNativePressRole(res.viewProps, staticConfig.Component)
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
