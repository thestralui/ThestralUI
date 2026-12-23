import { type ComponentType } from 'react';
type NavigationControl = 'NavigationBar' | 'NavigationPortrait' | 'NavigationLargeTitle' | 'NavigationToolbar' | 'NavigationSearchField' | 'NavigationHeaderCircle' | 'NavigationAccessoryButton' | 'NavigationSidebar' | 'NavigationTabs' | 'NavigationSplitView';
/** Declare platform hosts without resolving a native registration until mount. */
export declare function navigationHost<Props extends object>(component: NavigationControl, platform: 'ios' | 'android'): ComponentType<Props> | undefined;
export {};
//# sourceMappingURL=nativeNavigationHost.d.ts.map