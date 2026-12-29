import { type ComponentType } from 'react';
export declare function navigationTabEnvironment(): {
    platform: "android" | "ios" | "web";
    liquidGlassActive: boolean;
} | undefined;
export declare function hasScrollFocusRegion(): boolean;
type NavigationControl = 'NavigationBar' | 'NavigationPortrait' | 'NavigationLargeTitle' | 'NavigationToolbar' | 'NavigationSearchField' | 'NavigationHeaderCircle' | 'NavigationAccessoryButton' | 'NavigationSidebar' | 'NavigationTabs' | 'NavigationSplitView';
export declare function navigationPlatform(required?: NavigationControl): "android" | "ios" | "web" | undefined;
/** Declare platform hosts without resolving a native registration until mount. */
export declare function navigationHost<Props extends object>(component: NavigationControl, platform: 'ios' | 'android'): ComponentType<Props> | undefined;
export {};
//# sourceMappingURL=nativeNavigationHost.d.ts.map