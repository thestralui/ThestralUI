import { type ReactNode } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { NavigationTabsProps, NavigationSplitViewProps, NavigationSidebarProps } from './navigationTabTypes.js';
export type { NavigationTab, NavigationTabsProps, NavigationSplitViewProps, } from './navigationTabTypes.js';
export type { TabRouter } from './tabRouter.js';
export declare const NavigationScrollBottomInset: import("react").Context<number>;
export declare function useNavigationWideLayout(): boolean;
export declare function useNavigationStatusBarBackground(_color?: string): void;
export declare function NavigationAccessoryButton({ symbol, label, onPress, }: {
    symbol: SFSymbol;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element | null;
export declare function NavigationTabs({ router: { Tabs, NativeTabs }, items, direction, accessory, hidden, selectedTintColor, iconOnly, minimizeBehavior, }: NavigationTabsProps): import("react").JSX.Element | null;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, avoidTabAccessory, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element | null;
export declare function NavigationSplitView({ sidebar, children, minimumWidth, nativeSplitEnabled, direction, }: NavigationSplitViewProps): import("react").JSX.Element | null;
export declare function NavigationSidebar({ items, selected, onSelect, title, testID, }: NavigationSidebarProps): import("react").JSX.Element | null;
//# sourceMappingURL=tabs.native.d.ts.map