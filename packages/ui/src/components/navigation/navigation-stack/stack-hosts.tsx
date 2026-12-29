import {
  createContext,
  useContext,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { createNativeNavigationTheme } from './use-native-navigation-theme'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationToolbarProps,
  NavigationSearchFieldProps,
} from './stack-types'

type BarContent = {
  liquidGlassActive: boolean
  Portrait: ComponentType<{ action: NavigationAction; pinned?: boolean }>
}

export interface NavigationStackHosts {
  Navigator: ComponentType<{
    theme: ReturnType<typeof createNativeNavigationTheme>
    screens?: readonly string[]
    layout?: (props: { children: ReactElement }) => ReactElement
    transition: 'none' | 'fade' | 'default'
  }>
  Header: ComponentType<
    NavigationBarProps &
      BarContent & {
        first: boolean
        focused: boolean
        titleDetail: ReactNode
      }
  >
  Toolbar: ComponentType<NavigationToolbarProps & BarContent>
  Search: ComponentType<
    NavigationSearchFieldProps & {
      routeFocused: boolean
      searchFont: ReactNode
    }
  >
  useIsFirstRoute(): boolean
  useIsFocused(): boolean
}

const Hosts = createContext<NavigationStackHosts | null>(null)
export const NavigationStackProvider = Hosts.Provider
export function useStackHosts() {
  const hosts = useContext(Hosts)
  if (!hosts) throw new Error('NavigationStackProvider must wrap the route layout.')
  return hosts
}
