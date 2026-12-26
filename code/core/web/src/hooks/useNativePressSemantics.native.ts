import { isAndroid } from '@thestralui/constants'
import { NativeMenuContext } from '@thestralui/native'
import { use } from 'react'
import { hooks } from '../setupHooks'
import type { GetStyleResult, StaticConfig } from '../types'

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

export function useNativePressSemantics(
  viewProps: GetStyleResult['viewProps'] | undefined,
  config: StaticConfig,
  disabled: boolean | undefined
) {
  if (!viewProps || config.isHOC) return
  // Native accessibility APIs express a checked menu item as a checkbox.
  if (viewProps.role === 'menuitemcheckbox') viewProps.role = 'checkbox'
  setNativePressRole(viewProps, config.Component)
  if (
    isAndroid &&
    (viewProps.onPress || viewProps.onLongPress) &&
    !disabled &&
    !config.isInput &&
    !viewProps.asChild &&
    viewProps.accessible !== false &&
    viewProps.focusable !== false &&
    viewProps.tabIndex == null &&
    !use(NativeMenuContext)
  ) {
    // Both native View implementations map tabIndex to focusable, which installs
    // the Android click listener consumed by Pressability.
    viewProps.tabIndex = 0
  }
}

export function useInsideNativeMenu(): boolean {
  return isAndroid && use(NativeMenuContext)
}
