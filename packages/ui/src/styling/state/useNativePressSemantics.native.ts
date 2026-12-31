import { isAndroid } from '../../runtime/environment'
import { getNativeMenuContext } from '../../runtime/overlay/native-menu-context'
import { use, type ReactElement } from 'react'
import { hooks } from '../hosts'
import type { GetStyleResult, StaticConfig } from '../types/types'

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

  // Only a direct element can supply its own host or accessibility props.
  // Text and slottable collections have neither field.
  type SlotElement = ReactElement<
    Pick<typeof viewProps, 'accessible' | 'role' | 'accessibilityRole'>
  >
  const slot = viewProps.asChild
    ? (viewProps.children as Partial<SlotElement> | null | undefined)
    : undefined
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
    !use(getNativeMenuContext())
  ) {
    // Both native View implementations map tabIndex to focusable, which installs
    // the Android click listener consumed by Pressability.
    viewProps.tabIndex = 0
  }
}

export function useInsideNativeMenu(): boolean {
  return isAndroid && use(getNativeMenuContext())
}
