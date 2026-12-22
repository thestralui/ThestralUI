import type { ComponentType, PropsWithChildren, ReactNode, MouseEvent } from 'react';
import type { ColorValue, GestureResponderEvent, StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';
export type NavigationIconRenderer = (state: {
    focused: boolean;
    color: ColorValue;
    size: number;
}) => ReactNode;
export type NavigationPressEvent = GestureResponderEvent | MouseEvent<HTMLAnchorElement>;
type TabButtonProps = {
    children: ReactNode;
    testID?: string;
    role?: string;
    'aria-label'?: string;
    'aria-selected'?: boolean;
    href?: string;
    style?: StyleProp<ViewStyle>;
    onPress?: (event: NavigationPressEvent) => void;
    onLongPress?: (event: GestureResponderEvent) => void;
};
type Host<Props = object> = ComponentType<PropsWithChildren<Props>>;
export type TabBarProps = {
    state: {
        index: number;
        routes: readonly {
            key: string;
            name: string;
        }[];
    };
    emitter: {
        emit(event: {
            type: 'tabPress';
            target: string;
            canPreventDefault: true;
        }): {
            defaultPrevented: boolean;
        };
    };
    navigateToTab(key: string): void;
    insets: {
        bottom: number;
    };
};
/** Structural contracts for the two navigators and their direct route declarations. */
export interface TabRouter {
    Tabs: Host<{
        activityEnabled: boolean;
        tabBar?: (props: TabBarProps) => ReactNode;
        screenOptions: {
            headerShown: false;
            animation: 'none';
        } & Partial<{
            tabBarAllowFontScaling: boolean;
            tabBarStyle: StyleProp<ViewStyle>;
            tabBarLabelPosition: 'below-icon';
            tabBarLabelStyle: StyleProp<TextStyle>;
            tabBarBadgeStyle: StyleProp<TextStyle>;
            tabBarLabel: (state: {
                color: ColorValue | null;
                children: string;
            }) => ReactNode;
            tabBarActiveTintColor: string;
            tabBarInactiveTintColor: string;
        }>;
    }> & {
        Screen: ComponentType<{
            name: string;
            options: {
                title: string;
                tabBarAccessibilityLabel: string;
                tabBarButtonTestID?: string;
                tabBarBadge?: string | number;
                tabBarItemStyle?: StyleProp<ViewStyle>;
                tabBarButton?: (props: TabButtonProps) => ReactNode;
                tabBarIcon?: NavigationIconRenderer;
            };
        }>;
    };
    NativeTabs: Host<{
        hidden: boolean;
        activityEnabled: boolean;
        sidebarAdaptable?: boolean;
        labelStyle?: Pick<TextStyle, 'fontFamily' | 'fontSize' | 'fontWeight'>;
        minimizeBehavior?: 'automatic' | 'onScrollDown' | 'onScrollUp' | 'never';
        tintColor?: string;
        unstable_nativeProps: {
            direction?: 'rtl' | 'ltr';
        };
    }> & {
        BottomAccessory?: Host;
        Trigger: Host<{
            name: string;
            unstable_nativeProps?: {
                ios: {
                    standardAppearance?: undefined;
                    scrollEdgeAppearance?: undefined;
                    role?: 'search';
                    systemItem?: 'search';
                    automaticallyActivatesSearch?: boolean;
                };
            };
            testID?: string;
            accessibilityLabel: string;
        }> & {
            Label: ComponentType<{
                children?: string;
                hidden?: boolean;
            }>;
            Icon: ComponentType<{
                sf: SFSymbol | {
                    default: SFSymbol;
                    selected: SFSymbol;
                };
            }>;
            Badge: ComponentType<{
                children?: string;
            }>;
        };
    };
}
export {};
//# sourceMappingURL=tabRouter.d.ts.map