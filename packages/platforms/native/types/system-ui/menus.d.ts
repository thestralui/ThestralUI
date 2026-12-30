import { type ComponentType } from 'react';
import type { MenuAction, MenuViewProps } from '@thestralui/contracts/system-ui/menus';
type CommandAction = Omit<MenuAction, 'image' | 'subactions'> & {
    image?: unknown;
    subactions?: CommandAction[];
};
export declare function menuItems(actions: CommandAction[], material: boolean): Record<string, unknown>[] | null;
type CommandProps = Omit<MenuViewProps, 'actions'> & {
    items: Record<string, unknown>[];
    material: boolean;
};
export declare function createCommandMenu(Interaction: ComponentType<Record<string, unknown>>): ComponentType<CommandProps>;
export {};
//# sourceMappingURL=menus.d.ts.map