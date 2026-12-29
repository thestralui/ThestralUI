import type { ComponentRef, KeyboardEvent, PointerEvent } from 'react';
type Host = ComponentRef<'span'>;
export declare let menuDirection: (node: unknown) => 'ltr' | 'rtl' | undefined;
export declare let menuOpener: () => NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>> | null;
export declare let observePendingMenu: (node: unknown, dismiss: (event: KeyboardEvent['nativeEvent'] | PointerEvent['nativeEvent']) => void) => () => void;
export declare let isMenuAnchor: (node: unknown) => node is Host;
export declare let focusMenuCommand: (node: unknown) => void;
export declare let menuTriggerContains: (host: unknown, target: unknown) => boolean | undefined;
export declare let menuTriggerOrder: (first: unknown, second: unknown) => 1 | -1;
export declare let menuKeyTarget: (host: unknown, target: unknown) => {
    own: boolean;
    opensSubmenu: boolean;
};
export declare let restoreMenuTrigger: (host: unknown, released: () => void) => void;
export declare function bindMenuFocus(host: {
    menuDirection: typeof menuDirection;
    menuOpener: typeof menuOpener;
    observePendingMenu: typeof observePendingMenu;
    isMenuAnchor: typeof isMenuAnchor;
    focusMenuCommand: typeof focusMenuCommand;
    menuTriggerContains: typeof menuTriggerContains;
    menuTriggerOrder: typeof menuTriggerOrder;
    menuKeyTarget: typeof menuKeyTarget;
    restoreMenuTrigger: typeof restoreMenuTrigger;
}): void;
export {};
//# sourceMappingURL=menu-focus.d.ts.map