import { type ReactNode } from 'react';
import type { NavigationTabsProps } from './navigationTabTypes.js';
export type { NavigationTab, NavigationTabsProps } from './navigationTabTypes.js';
export type { TabRouter } from './navigationTabTypes.js';
export { NavigationScreenProvider } from './navigationLayout.js';
export declare const NavigationScrollBottomInset: import("react").Context<number>;
export declare function useNavigationWideLayout(): boolean;
export declare function useNavigationStatusBarBackground(_color?: string): void;
export declare function NavigationAccessoryButton({ symbol, label, onPress, }: {
    symbol: string;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element | null;
export declare function NavigationTabs({ router, items, direction, accessory, hidden, selectedTintColor, iconOnly, minimizeBehavior, }: NavigationTabsProps): import("react").JSX.Element | null;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, avoidTabAccessory, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element | null;
export type { NavigationSplitViewProps } from './navigationSplitViewTypes.js';
export { NavigationSplitView } from './navigationSplitView.native.js';
export { NavigationSidebar } from './navigationSidebar.native.js';
//# sourceMappingURL=tabViews.native.d.ts.map