import { type ComponentType, type ReactNode } from 'react';
export declare const wideNavigationWidth = 768;
export declare const railIconSize = 22;
export declare const TopNavigation: import("react").Context<boolean>;
export declare const NativeScrollRegistration: import("react").Context<boolean>;
export declare const ExpandedSplit: import("react").Context<boolean>;
export declare const NavigationDirection: import("react").Context<"ltr" | "rtl" | undefined>;
type ScreenHost<Props = object> = ComponentType<Props & {
    children: NonNullable<ReactNode>;
}>;
type ScreenHosts = {
    Split: {
        Host: ScreenHost<{
            preferredDisplayMode: 'oneBesideSecondary' | 'secondaryOnly';
            preferredSplitBehavior: 'tile';
            primaryBackgroundStyle: 'sidebar';
            primaryEdge: 'trailing' | 'leading';
            topColumnForCollapsing: 'secondary';
        }>;
        Column: ScreenHost;
    };
    ScrollViewMarker: ScreenHost<{
        style: {
            flex: number;
            marginBottom?: number;
        };
    }>;
    SafeAreaView: ScreenHost<{
        edges: {
            left: true;
            right: true;
        };
        style: {
            flex: number;
            direction: 'ltr';
        };
    }>;
};
export declare const NavigationScreens: import("react").Context<(() => ScreenHosts) | undefined>;
export declare const NavigationScreenProvider: import("react").Provider<(() => ScreenHosts) | undefined>;
export {};
//# sourceMappingURL=navigation-layout.d.ts.map