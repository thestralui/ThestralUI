import type { MenuAction, MenuViewProps } from '@thestralui/contracts/system-ui/menus';
import type { Context } from 'react';
import type { getNativeCapabilities } from './control-mode.js';
export declare let NativeMenuContext: Context<boolean>;
export type ExpoMenuAction = Omit<MenuAction, 'image' | 'subactions'> & {
    image?: unknown;
    subactions?: ExpoMenuAction[];
};
export type ExpoMenuViewProps = Omit<MenuViewProps, 'actions'> & {
    actions: ExpoMenuAction[];
};
type MenuHost = ReturnType<typeof getNativeCapabilities>;
export declare let encodeMenuItems: <T extends readonly object[]>(platform: MenuHost['platform'], items: T) => T | string;
export declare let resolveMenuRequest: (host: MenuHost, request: string, items: readonly object[]) => Promise<void> | undefined;
export declare let prepareMenuReturn: (host: MenuHost, anchorID: string) => void;
export declare function bindMenuCommon(host: {
    NativeMenuContext: typeof NativeMenuContext;
}): void;
export declare function bindMenuNative(host: {
    encodeMenuItems: typeof encodeMenuItems;
    resolveMenuRequest: typeof resolveMenuRequest;
    prepareMenuReturn: typeof prepareMenuReturn;
}): void;
export {};
//# sourceMappingURL=menu.d.ts.map