import type { ReactNode } from 'react';
import type { ColorValue, GestureResponderEvent, StyleProp, TextStyle, ViewStyle, PressEvent } from '../navigation-bar/navigation-button.js';
import type { createNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme.js';
type NavigationIconRenderer = (state: {
    focused: boolean;
    color: ColorValue;
    size: number;
}) => ReactNode;
export type TabSelection = {
    selected(name: string): boolean;
    select(name: string): void;
    bottomInset: number;
};
type TabButton = {
    children: ReactNode;
    testID?: string;
    role?: string;
    label?: string;
    selected?: boolean;
    href?: string;
    style?: StyleProp<ViewStyle>;
    onPress(event: PressEvent): void;
    onLongPress?: (event: GestureResponderEvent) => void;
    reveal(node: unknown): void;
};
type Bar = {
    items: readonly NavigationTab[];
    hidden: boolean;
};
export interface TabRouter {
    system(options: Bar & Pick<NavigationTabsProps, 'direction' | 'accessory' | 'selectedTintColor' | 'iconOnly' | 'minimizeBehavior' | 'lazy'> & {
        expanded: boolean;
        tablet?: boolean;
        liquidGlassActive: boolean;
    }): React.ReactElement;
    material(options: Bar & {
        renderBar(selection: TabSelection): ReactNode;
    }): React.ReactElement;
    drawn(options: Bar & {
        theme: ReturnType<typeof createNativeNavigationTheme>;
        activeColor: string;
        inactiveColor: string;
        captionStyle: StyleProp<TextStyle>;
        barStyle: ViewStyle;
        iconStyle?: StyleProp<ViewStyle>;
        minimumWidth?: number;
        minimums?: readonly number[];
        renderLabel(label: string, color: ColorValue | null): ReactNode;
        renderButton(button: TabButton): ReactNode;
        renderIcon(item: NavigationTab, state: Parameters<NavigationIconRenderer>[0]): ReactNode;
    }): React.ReactElement;
}
type Direction = 'rtl' | 'ltr';
export interface NavigationTab {
    /** Name of the child route in the surrounding layout. */
    name: string;
    label: string;
    accessibilityLabel?: string;
    testID?: string;
    symbol?: string;
    selectedSymbol?: string;
    role?: 'search';
    badge?: number | string;
    /** Browser URL for the corresponding route in the expanded sidebar. */
    href?: string;
    renderIcon?: NavigationIconRenderer;
}
export interface NavigationTabsProps {
    router: TabRouter;
    items: readonly NavigationTab[];
    direction?: Direction;
    /** A companion action in the system tab accessory; drawn navigators reserve its own cell in the bar. */
    accessory?: ReactNode;
    hidden?: boolean;
    /** On iOS, mount a system tab's screen on its first visit. Defaults to false. */
    lazy?: boolean;
    /** Hide visible titles while preserving the name and position of every system tab. */
    iconOnly?: boolean;
    selectedTintColor?: string;
    /** Center compact browser tabs in a capsule, preserving expanded navigation. */
    compactWebCapsule?: boolean;
    minimizeBehavior?: 'automatic' | 'onScrollDown' | 'onScrollUp' | 'never';
}
export {};
//# sourceMappingURL=navigation-tab-types.d.ts.map