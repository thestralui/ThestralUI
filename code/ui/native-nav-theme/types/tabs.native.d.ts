import * as views from './tabViews.native.js';
export * from './tabViews.native.js';
export type { TabRouter, NavigationTabsProps } from './tabEntry.js';
export declare const NavigationTabs: <Hosts extends import("./tabAdapter.js").ExpoTabHosts<"magnifyingglass">>({ router, ...props }: import("./tabEntry.js").NavigationTabsProps<Hosts>) => import("react").JSX.Element;
export declare const NavigationSplitView: (props: views.NavigationSplitViewProps) => import("react").JSX.Element;
export declare const NavigationScrollContent: (props: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    embedded?: 'intrinsic' | 'fill';
    obscured?: boolean;
}) => import("react").JSX.Element;
//# sourceMappingURL=tabs.native.d.ts.map