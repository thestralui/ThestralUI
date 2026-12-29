import { useContext } from 'react'
import { ExpandedSplit } from './navigation-layout'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { systemStackTheme } from './system-stack-theme'
import { getScreenLayout } from './screen-layout'
import { useStackHosts } from './stack-hosts'
import { useNativeNavigationTheme } from './use-native-navigation-theme'

export interface NavigationStackProps {
  screens?: readonly string[]
  reducedMotion?: boolean
  preferCrossFade?: boolean
}

/** The host owns the stack. Each route configures its bar using NavigationBar. */
export function NavigationStack({
  screens,
  reducedMotion,
  preferCrossFade,
}: NavigationStackProps) {
  const { Navigator } = useStackHosts()
  const { theme } = useNativeNavigationTheme()
  const expanded = useContext(ExpandedSplit)
  // Sliding the detail pane exposes the previous route beside the fixed rail.
  const transition =
    expanded && getNativeCapabilities().platform === 'android' ? 'fade' : 'default'
  return (
    <Navigator
      theme={systemStackTheme(theme)}
      screens={screens}
      layout={getScreenLayout()}
      transition={preferCrossFade ? 'fade' : reducedMotion ? 'none' : transition}
    />
  )
}
