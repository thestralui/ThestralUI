import type { PropsWithChildren, ReactNode } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { NavigationIconRenderer, TabRouter } from './tabRouter.js';
type Direction = 'rtl' | 'ltr';
export interface NavigationTab {
    /** Name of the child route in the Expo Router layout. */
    name: string;
    label: string;
    accessibilityLabel?: string;
    testID?: string;
    symbol?: SFSymbol;
    selectedSymbol?: SFSymbol;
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
    /** Hide visible titles while preserving the name and position of every system tab. */
    iconOnly?: boolean;
    selectedTintColor?: string;
    /** Center compact browser tabs in a capsule, preserving expanded navigation. */
    compactWebCapsule?: boolean;
    minimizeBehavior?: 'automatic' | 'onScrollDown' | 'onScrollUp' | 'never';
}
export interface NavigationSplitViewProps extends PropsWithChildren {
    sidebar: ReactNode;
    minimumWidth?: number;
    /** Enable after applying the Expo Router config plugin and rebuilding the iOS app. */
    nativeSplitEnabled?: boolean;
    direction?: Direction;
}
export interface NavigationSidebarProps {
    items: readonly NavigationTab[];
    selected?: string;
    onSelect: (name: string) => void;
    title?: string;
    testID?: string;
}
export {};
//# sourceMappingURL=navigationTabTypes.d.ts.map