import { type PropsWithChildren, type ReactNode } from 'react';
import type { NavigationAction, NavigationBarProps, NavigationSearchFieldProps, NavigationToolbarProps } from '../navigation-stack/stack-types.js';
import type { NavigationTab } from './tabs.js';
import type { TabSelection } from './navigation-tab-types.js';
export declare function MaterialSearchScope({ children }: PropsWithChildren): import("react").JSX.Element;
export declare function MaterialHeader(props: NavigationBarProps): import("react").JSX.Element;
export declare function MaterialToolbar({ groups }: NavigationToolbarProps): import("react").JSX.Element;
export declare function MaterialIconButton({ kind, action, diameter, }: {
    kind: 'circle' | 'accessory';
    action: NavigationAction;
    diameter: number;
}): import("react").JSX.Element | null;
export declare function MaterialSearchField(props: NavigationSearchFieldProps): import("react").JSX.Element | null;
export declare function MaterialTabs({ items, accessory, iconOnly, selected: isSelected, select, bottomInset, }: TabSelection & {
    items: readonly NavigationTab[];
    accessory?: ReactNode;
    iconOnly?: boolean;
}): import("react").JSX.Element | null;
//# sourceMappingURL=material-navigation.d.ts.map