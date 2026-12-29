import { createContext, type ComponentType, type ReactNode } from 'react'

export const wideNavigationWidth = 768
export const railIconSize = 22
export const TopNavigation = createContext(false)
export const NativeScrollRegistration = createContext(false)
export const ExpandedSplit = createContext(false)
export const NavigationDirection = createContext<'rtl' | 'ltr' | undefined>(undefined)

type ScreenHost<Props = object> = ComponentType<
  Props & { children: NonNullable<ReactNode> }
>
type ScreenHosts = {
  Split: {
    Host: ScreenHost<{
      preferredDisplayMode: 'oneBesideSecondary' | 'secondaryOnly'
      preferredSplitBehavior: 'tile'
      primaryBackgroundStyle: 'sidebar'
      primaryEdge: 'trailing' | 'leading'
      topColumnForCollapsing: 'secondary'
    }>
    Column: ScreenHost
  }
  ScrollViewMarker: ScreenHost<{ style: { flex: number; marginBottom?: number } }>
  SafeAreaView: ScreenHost<{
    edges: { left: true; right: true }
    style: { flex: number; direction: 'ltr' }
  }>
}

export const NavigationScreens = createContext<(() => ScreenHosts) | undefined>(undefined)
export const NavigationScreenProvider = NavigationScreens.Provider
