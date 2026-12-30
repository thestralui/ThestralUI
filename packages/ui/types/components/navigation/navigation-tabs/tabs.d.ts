import { type ReactNode } from 'react';
import type { NavigationTabsProps } from './navigation-tab-types.js';
export type { NavigationTab, NavigationTabsProps } from './navigation-tab-types.js';
export type { TabRouter } from './navigation-tab-types.js';
export { NavigationScreenProvider } from '../navigation-stack/navigation-layout.js';
/** Distance from the lower scroll viewport edge to the top of an overlaid control. */
export declare const NavigationScrollBottomInset: import("react").Context<number>;
/** True when the enclosing split navigator is presenting its sidebar. */
export declare function useNavigationWideLayout(): boolean;
export declare function NavigationAccessoryButton({ label, icon, onPress, }: {
    symbol: string;
    label: string;
    icon: ReactNode;
    onPress: () => void;
}): import("react").JSX.Element;
/** Mount in a route layout, with one child route (or stack) per item. */
export declare function NavigationTabs({ router, items, direction, accessory, hidden, selectedTintColor, compactWebCapsule, }: NavigationTabsProps): import("react").JSX.Element;
/** Wrap one primary scroll view directly to register it with the owning native screen. */
export declare function NavigationScrollContent({ children, embedded, obscured, }: {
    children: React.ReactElement;
    avoidTabAccessory?: boolean;
    /** A toolbar or pane whose parent already accounts for system and accessory insets. */
    embedded?: 'intrinsic' | 'fill';
    /** Exclude a covered Android pane from reader, keyboard and pointer input. */
    obscured?: boolean;
}): import("react").JSX.Element;
export type { NavigationSplitViewProps } from '../navigation-split-view/navigation-split-view.types.js';
export { NavigationSplitView, useNavigationStatusBarBackground, } from '../navigation-split-view/navigation-split-view.parts.js';
export { NavigationSidebar } from '../navigation-sidebar/navigation-sidebar.parts.js';
//# sourceMappingURL=tabs.d.ts.map