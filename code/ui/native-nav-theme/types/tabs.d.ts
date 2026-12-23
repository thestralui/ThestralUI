import { type ReactNode } from 'react';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { NavigationTabsProps, NavigationSplitViewProps, NavigationSidebarProps } from './navigationTabTypes.js';
export type { NavigationTab, NavigationTabsProps, NavigationSplitViewProps, } from './navigationTabTypes.js';
export type { TabRouter } from './tabRouter.js';
/** Match the Android rail behind the status icons to the focused detail header. */
export declare function useNavigationStatusBarBackground(color?: string): void;
/** Distance from the lower scroll viewport edge to the top of an overlaid control. */
export declare const NavigationScrollBottomInset: import("react").Context<number>;
/** True when the enclosing split navigator is presenting its sidebar. */
export declare function useNavigationWideLayout(): boolean;
export declare function NavigationAccessoryButton({ label, icon, onPress, }: {
    symbol: SFSymbol;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element;
/** Mount in a route layout, with one child route (or stack) per item. */
export declare function NavigationTabs({ router: { Tabs }, items, direction, accessory, hidden, selectedTintColor, compactWebCapsule, }: NavigationTabsProps): import("react").JSX.Element;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, avoidTabAccessory, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element;
export declare function NavigationSplitView({ sidebar, children, minimumWidth, direction, }: NavigationSplitViewProps): import("react").JSX.Element;
/** Sidebar content for NavigationSplitView. Row labels can wrap at accessibility sizes. */
export declare function NavigationSidebar({ items, selected, onSelect, title, testID, }: NavigationSidebarProps): import("react").JSX.Element;
//# sourceMappingURL=tabs.d.ts.map