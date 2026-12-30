import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { Platform } from './navigation-primitives'
import { createElement, type ComponentType } from 'react'
import { controlHost } from '../../../styling/ports/native-controls'

export function navigationTabEnvironment() {
  if (resolveControl('NavigationTabs').kind !== 'native') return
  const { platform, liquidGlassActive } = getNativeCapabilities()
  return { platform, liquidGlassActive }
}

export function hasScrollFocusRegion() {
  return !!controlHost('ScrollFocusRegion')
}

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

export function navigationPlatform(required?: NavigationControl) {
  const { platform } = getNativeCapabilities()
  if (!required || resolveControl(required).kind === 'native') return platform
}

/** Declare platform hosts without resolving a native registration until mount. */
export function navigationHost<Props extends object>(
  component: NavigationControl,
  platform?: 'ios' | 'android'
): { readonly Host: ComponentType<Props> | undefined; name: NavigationControl } {
  function NavigationHost(props: Props) {
    if (resolveControl(component).kind !== 'native') return null
    const Host = controlHost<Props>(component)
    return Host ? createElement(Host, props) : null
  }
  return {
    name: component,
    get Host() {
      return !platform || Platform.OS === platform ? NavigationHost : undefined
    },
  }
}
