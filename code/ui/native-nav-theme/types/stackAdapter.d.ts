import { type ComponentType, type PropsWithChildren, type ReactElement, type ReactNode } from 'react';
import type { SearchBarProps } from './screens.native.js';
import type { SFSymbol } from './tabAdapter.js';
import type { NavigationStackHosts, useNativeNavigationTheme } from './routerBindings.js';
type Host<Props = object> = ComponentType<PropsWithChildren<Props>>;
type FontStyle = {
    color?: string;
};
type TintStyle = {
    color?: string;
    backgroundColor?: string;
    shadowColor?: 'transparent';
};
type Action<Name extends string> = {
    icon?: Name;
    disabled?: boolean;
    onPress?: () => void;
};
type ToolbarHost<Name extends string> = Host<{
    placement: 'left' | 'right' | 'bottom';
    tintColor?: string;
}> & {
    Button: Host<Action<Name> & {
        style?: FontStyle;
        accessibilityLabel: string;
        selected?: boolean;
        separateBackground?: boolean;
        hidesSharedBackground?: boolean;
    }>;
    Menu: Host<{
        disabled?: boolean;
        style?: FontStyle;
        title: string;
        accessibilityLabel: string;
        icon?: Name;
    }>;
    MenuAction: Host<Action<Name> & {
        isOn?: boolean;
    }>;
    Spacer: Host<{
        sharesBackground: boolean;
    }>;
    View?: ComponentType<{
        hidesSharedBackground: boolean;
        children: ReactElement;
    }>;
};
type ScreenHost = Host<{
    name?: string;
    options?: {
        title: string;
    };
}> & {
    BackButton: ComponentType<{
        hidden: boolean;
        displayMode?: 'minimal';
        children?: string;
    }>;
};
export interface ExpoStackHosts<Name extends string = SFSymbol> {
    Stack: Host<{
        activityEnabled: number;
        screenLayout?: (props: {
            children: ReactElement;
        }) => ReactElement;
        screenOptions: {
            headerShown: boolean;
            gestureEnabled: boolean;
            animation: 'none' | 'fade' | 'default';
        };
    }> & {
        Screen: ScreenHost;
        Header: Host<{
            style: TintStyle;
            transparent?: boolean;
        }>;
        Title: Host<{
            style?: FontStyle;
            largeStyle?: FontStyle;
            large: boolean;
            asChild?: boolean;
        }>;
        Toolbar: ToolbarHost<Name>;
        SearchBar: ComponentType<SearchBarProps>;
    };
    ThemeProvider: ComponentType<{
        value: ReturnType<typeof useNativeNavigationTheme>['theme'];
        children: ReactNode;
    }>;
    useIsFirstRoute: () => boolean;
    useIsFocused: () => boolean;
}
export declare function createStackAdapter<Name extends string = SFSymbol>({ Stack, ThemeProvider, useIsFocused, useIsFirstRoute, }: ExpoStackHosts<Name>): NavigationStackHosts;
export {};
//# sourceMappingURL=stackAdapter.d.ts.map