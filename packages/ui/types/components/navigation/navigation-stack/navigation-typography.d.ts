import type { NavigationAction, NavigationBarProps, NavigationMenu, NavigationToolbarProps } from './stack-types.js';
export declare function NavigationItemTitle({ subtitle, menu, alignment, }: {
    subtitle?: string;
    menu?: NavigationMenu;
    alignment?: NavigationBarProps['titleAlignment'];
}): import("react").JSX.Element | null;
export declare function SystemAccessoryButton({ symbol, label, onPress, }: {
    symbol: string;
    label: string;
    onPress: () => void;
}): import("react").JSX.Element | null;
/** The floating action is a UIButton. Items inside a header use UIBarButtonItem directly. */
export declare function NavigationItemButton({ action, diameter, pointSize, tint, foregroundColor, }: NonNullable<NavigationAction['symbolGlass']> & {
    action: NavigationAction;
}): import("react").JSX.Element | null;
export declare function NavigationPortrait({ action, pinned, }: {
    action: NavigationAction;
    pinned?: boolean;
}): import("react").JSX.Element | null;
export declare function NavigationSearchFont({ accessory, submitKey, autoCorrect, spellCheck, }: {
    submitKey?: string;
    autoCorrect?: boolean;
    spellCheck?: boolean;
    accessory?: Pick<NavigationAction, 'id' | 'label' | 'systemImage' | 'onPress'>;
}): import("react").JSX.Element | null;
export declare function systemActionToolbar({ groups }: NavigationToolbarProps): import("react").JSX.Element | null;
//# sourceMappingURL=navigation-typography.d.ts.map