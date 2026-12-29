import type { ComponentType, ReactElement } from 'react';
import type { MenuAction, MenuViewProps, NativeMenuAdapter } from '@thestralui/contracts/system-ui/menus';
export type ExpoMenuAction = Omit<MenuAction, 'image' | 'subactions'> & {
    image?: unknown;
    subactions?: ExpoMenuAction[];
};
export type ExpoMenuViewProps = Omit<MenuViewProps, 'actions'> & {
    actions: ExpoMenuAction[];
};
export declare function createMenuAdapter(NativeMenuView: ComponentType<ExpoMenuViewProps>, isAndroid: boolean, SubmenuNavigation: ComponentType<{
    children: ReactElement<ExpoMenuViewProps>;
}>): NativeMenuAdapter;
//# sourceMappingURL=menu.d.ts.map