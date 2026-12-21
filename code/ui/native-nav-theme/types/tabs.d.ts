import { type PropsWithChildren, type ReactNode } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { NavigationIconRenderer, TabRouter } from './tabRouter.js';
export type { TabRouter } from './tabRouter.js';
type Direction = 'rtl' | 'ltr';
/** Match the Android rail behind the status icons to the focused detail header. */
export declare function useNavigationStatusBarBackground(color?: string): void;
/** Distance from the lower scroll viewport edge to the top of an overlaid control. */
export declare const NavigationScrollBottomInset: import("react").Context<number>;
/** True when the enclosing split navigator is presenting its sidebar. */
export declare function useNavigationWideLayout(): boolean;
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
export declare function NavigationAccessoryButton({ symbol, label, icon, onPress, }: {
    symbol: SFSymbol;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element;
/** Mount in a route layout, with one child route (or stack) per item. */
export declare function NavigationTabs({ router: { Tabs, NativeTabs }, items, direction, accessory, hidden, selectedTintColor, compactWebCapsule, iconOnly, minimizeBehavior, }: NavigationTabsProps): import("react").JSX.Element;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, avoidTabAccessory, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element;
export interface NavigationSplitViewProps extends PropsWithChildren {
    sidebar: ReactNode;
    minimumWidth?: number;
    /** Enable after applying the Expo Router config plugin and rebuilding the iOS app. */
    nativeSplitEnabled?: boolean;
    direction?: Direction;
}
export declare function NavigationSplitView({ sidebar, children, minimumWidth, nativeSplitEnabled, direction, }: NavigationSplitViewProps): import("react").JSX.Element;
interface NavigationSidebarProps {
    items: readonly NavigationTab[];
    selected?: string;
    onSelect: (name: string) => void;
    title?: string;
    testID?: string;
}
/** Sidebar content for NavigationSplitView. Row labels can wrap at accessibility sizes. */
export declare function NavigationSidebar({ items, selected, onSelect, title, testID, }: NavigationSidebarProps): import("react").JSX.Element;
//# sourceMappingURL=tabs.d.ts.map