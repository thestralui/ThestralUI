import { type ComponentType } from 'react';
type NavigationControl = 'NavigationBar' | 'NavigationPortrait' | 'NavigationLargeTitle' | 'NavigationToolbar' | 'NavigationSearchField' | 'NavigationHeaderCircle' | 'NavigationAccessoryButton' | 'NavigationSidebar' | 'NavigationTabs' | 'NavigationSplitView';
/** Resolve once, before a route mounts. An unavailable view never selects a JS control. */
export declare function navigationHost<Props extends object>(component: NavigationControl, platform: 'ios' | 'android'): ComponentType<Props> | undefined;
export {};
//# sourceMappingURL=nativeNavigationHost.d.ts.map