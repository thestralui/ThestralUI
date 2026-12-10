import { type ComponentType, type PropsWithChildren, type ReactElement, type ReactNode } from 'react';
import type { useNavigationFont } from './navigationTypography.js';
import type { SearchBarProps } from 'react-native-screens';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { createNativeNavigationTheme } from './index.js';
type Host<Props = object> = ComponentType<PropsWithChildren<Props>>;
type FontStyle = ReturnType<typeof useNavigationFont>;
type TintStyle = {
    color: string;
    backgroundColor?: string;
    shadowColor?: 'transparent';
};
type Action = {
    icon?: SFSymbol;
    disabled?: boolean;
    onPress?: () => void;
};
type ToolbarHost = Host<{
    placement: 'left' | 'right' | 'bottom';
    tintColor?: string;
}> & {
    Button: Host<Action & {
        style: FontStyle;
        accessibilityLabel: string;
        selected?: boolean;
        separateBackground?: boolean;
        hidesSharedBackground?: boolean;
    }>;
    Menu: Host<{
        style: FontStyle;
        title: string;
        accessibilityLabel: string;
        icon?: SFSymbol;
    }>;
    MenuAction: Host<Action & {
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
        displayMode: 'minimal';
        children?: string;
    }>;
};
export interface NavigationStackHosts {
    Stack: Host<{
        activityEnabled: number;
        screenLayout?: (props: {
            children: ReactElement;
        }) => ReactElement;
        screenOptions: {
            headerShown: boolean;
            gestureEnabled: boolean;
            headerBackButtonDisplayMode: 'minimal';
            animation: 'none' | 'fade' | 'default';
        };
    }> & {
        Screen: ScreenHost;
        Header: Host<{
            style: TintStyle;
            transparent?: boolean;
        }>;
        Title: Host<{
            style: FontStyle;
            largeStyle: FontStyle;
            large: boolean;
            asChild?: boolean;
        }>;
        Toolbar: ToolbarHost;
        SearchBar: ComponentType<SearchBarProps>;
    };
    ThemeProvider: ComponentType<{
        value: ReturnType<typeof createNativeNavigationTheme>;
        children: ReactNode;
    }>;
    useIsFirstRoute: () => boolean;
    useIsFocused: () => boolean;
}
export declare const NavigationStackProvider: import("react").Provider<NavigationStackHosts | null>;
export declare function useStackHosts(): NavigationStackHosts;
export {};
//# sourceMappingURL=stackHosts.d.ts.map