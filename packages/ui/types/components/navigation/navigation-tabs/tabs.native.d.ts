import { type ReactNode } from 'react';
import type { NavigationTabsProps } from './navigation-tab-types.js';
export type { NavigationTab, NavigationTabsProps } from './navigation-tab-types.js';
export type { TabRouter } from './navigation-tab-types.js';
export { NavigationScreenProvider } from '../navigation-stack/navigation-layout.js';
export declare const NavigationScrollBottomInset: import("react").Context<number>;
export declare function useNavigationWideLayout(): boolean;
export declare function useNavigationStatusBarBackground(_color?: string): void;
export declare function NavigationAccessoryButton({ symbol, label, onPress, }: {
    symbol: string;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element | null;
export declare function NavigationTabs({ router, items, direction, accessory, hidden, lazy, selectedTintColor, iconOnly, minimizeBehavior, }: NavigationTabsProps): import("react").JSX.Element | null;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, avoidTabAccessory, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element | null;
export type { NavigationSplitViewProps } from '../navigation-split-view/navigation-split-view.types.js';
export { NavigationSplitView } from '../navigation-split-view/navigation-split-view.parts.native.js';
export { NavigationSidebar } from '../navigation-sidebar/navigation-sidebar.parts.native.js';
//# sourceMappingURL=tabs.native.d.ts.map