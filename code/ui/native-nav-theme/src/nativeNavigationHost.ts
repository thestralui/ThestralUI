import { resolveControl } from '@thestralui/web'
import { Platform } from './navigationPrimitives'
import { createElement, type ComponentType } from 'react'
import { controlHost } from '@thestralui/native'

type NavigationControl =
  | 'NavigationBar'
  | 'NavigationPortrait'
  | 'NavigationLargeTitle'
  | 'NavigationToolbar'
  | 'NavigationSearchField'
  | 'NavigationHeaderCircle'
  | 'NavigationAccessoryButton'
  | 'NavigationSidebar'
  | 'NavigationTabs'
  | 'NavigationSplitView'

/** Declare platform hosts without resolving a native registration until mount. */
export function navigationHost<Props extends object>(
  component: NavigationControl,
  platform: 'ios' | 'android'
): ComponentType<Props> | undefined {
  if (Platform.OS !== platform) return

  return function NavigationHost(props: Props) {
    if (resolveControl(component).kind !== 'native') return null
    const Host = controlHost<Props>(component)
    return Host ? createElement(Host, props) : null
  }
}
