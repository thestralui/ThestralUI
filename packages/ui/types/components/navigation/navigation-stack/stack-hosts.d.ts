import { type ComponentType, type ReactElement, type ReactNode } from 'react';
import type { createNativeNavigationTheme } from './use-native-navigation-theme.js';
import type { NavigationAction, NavigationBarProps, NavigationToolbarProps, NavigationSearchFieldProps } from './stack-types.js';
type BarContent = {
    liquidGlassActive: boolean;
    Portrait: ComponentType<{
        action: NavigationAction;
        pinned?: boolean;
    }>;
};
export interface NavigationStackHosts {
    Navigator: ComponentType<{
        theme: ReturnType<typeof createNativeNavigationTheme>;
        screens?: readonly string[];
        layout?: (props: {
            children: ReactElement;
        }) => ReactElement;
        transition: 'none' | 'fade' | 'default';
    }>;
    Header: ComponentType<NavigationBarProps & BarContent & {
        first: boolean;
        focused: boolean;
        titleDetail: ReactNode;
    }>;
    Toolbar: ComponentType<NavigationToolbarProps & BarContent>;
    Search: ComponentType<NavigationSearchFieldProps & {
        routeFocused: boolean;
        searchFont: ReactNode;
    }>;
    useIsFirstRoute(): boolean;
    useIsFocused(): boolean;
}
export declare const NavigationStackProvider: import("react").Provider<NavigationStackHosts | null>;
export declare function useStackHosts(): NavigationStackHosts;
export {};
//# sourceMappingURL=stack-hosts.d.ts.map