import { getNativeCapabilities, resolveControl } from '@thestralui/web'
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

/** Resolve once, before a route mounts. An unavailable view never selects a JS control. */
export function navigationHost<Props extends object>(
  component: NavigationControl,
  platform: 'ios' | 'android'
): ComponentType<Props> | undefined {
  if (getNativeCapabilities().platform !== platform) return
  const entry = resolveControl(component)
  if (entry.kind !== 'native') return

  return function NavigationHost(props: Props) {
    const Host = controlHost<Props>(component)
    return Host ? createElement(Host, props) : null
  }
}
