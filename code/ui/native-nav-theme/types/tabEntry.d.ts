import { type ComponentType } from 'react';
import type { NavigationTabsProps as ViewProps, TabRouter as TabBindings } from './navigationTabTypes.js';
import { type ExpoTabHosts } from './tabAdapter.js';
type NativeHosts = ExpoTabHosts<'magnifyingglass'>;
type TabSymbol<Hosts extends NativeHosts> = Extract<Extract<React.ComponentProps<Hosts['NativeTabs']['Trigger']['Icon']>, {
    sf?: unknown;
}>['sf'], string>;
export type TabRouter<Hosts extends NativeHosts = NativeHosts> = TabBindings | (Hosts & ExpoTabHosts<TabSymbol<Hosts>>);
export type NavigationTabsProps<Hosts extends NativeHosts = NativeHosts> = Omit<ViewProps, 'router'> & {
    router: TabRouter<Hosts>;
};
export declare function withTabRouter(View: ComponentType<ViewProps>): <Hosts extends NativeHosts>({ router, ...props }: NavigationTabsProps<Hosts>) => import("react").JSX.Element;
export {};
//# sourceMappingURL=tabEntry.d.ts.map