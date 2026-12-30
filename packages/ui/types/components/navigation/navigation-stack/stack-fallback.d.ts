import { type ReactNode, type ComponentProps } from 'react';
import { View } from './navigation-primitives.js';
import type { NavigationBarProps, NavigationSearchFieldProps, NavigationToolbarProps } from './stack-types.js';
export declare function DrawnNavigationBar({ title, minimumTopInset, subtitle, titleMenu, titleRole, backgroundColor, foregroundColor, largeTitle, back, leading, trailing, columnStyle, compactTitle, toolbarSlot, }: NavigationBarProps & {
    columnStyle?: ComponentProps<typeof View>['style'];
    compactTitle?: boolean;
    toolbarSlot?: ReactNode;
}): import("react").JSX.Element;
export declare function ToolbarGroups({ groups }: Pick<NavigationToolbarProps, 'groups'>): import("react").JSX.Element[];
export declare function DrawnNavigationToolbar({ groups, hidden }: NavigationToolbarProps): import("react").JSX.Element | null;
export declare function DrawnSearchField({ value, onChangeText, label, placeholder, autoFocus, onFocusChange, onSubmit, submitKey, testID, dismissLabel, dismissTestID, dismissOnChange, accessory, placement, backgroundColor, foregroundColor, }: NavigationSearchFieldProps): import("react").JSX.Element;
//# sourceMappingURL=stack-fallback.d.ts.map