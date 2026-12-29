import { useMemo, type ComponentType } from 'react'
import type {
  NavigationTabsProps as ViewProps,
  TabRouter as TabBindings,
} from '../../../../packages/ui/src/components/navigation/navigation-tabs/navigation-tab-types'
import { createTabRouter, type ExpoTabHosts } from './tabRouter'

// A search tab uses the system search glyph. Infer the router's complete
// symbol vocabulary from its Icon, including selected-state pairs.
type NativeHosts = ExpoTabHosts<'magnifyingglass'>
type TabSymbol<Hosts extends NativeHosts> = Extract<
  Extract<
    React.ComponentProps<Hosts['NativeTabs']['Trigger']['Icon']>,
    { sf?: unknown }
  >['sf'],
  string
>
export type TabRouter<Hosts extends NativeHosts = NativeHosts> =
  | TabBindings
  | (Hosts & ExpoTabHosts<TabSymbol<Hosts>>)

export type NavigationTabsProps<Hosts extends NativeHosts = NativeHosts> = Omit<
  ViewProps,
  'router'
> & { router: TabRouter<Hosts> }

export function withTabRouter(View: ComponentType<ViewProps>) {
  return function NavigationTabs<Hosts extends NativeHosts>({
    router,
    ...props
  }: NavigationTabsProps<Hosts>) {
    const binding = useMemo(
      () => ('material' in router ? router : createTabRouter<TabSymbol<Hosts>>(router)),
      [router]
    )
    return <View {...props} router={binding} />
  }
}
