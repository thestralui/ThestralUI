import React from 'react';
import type { ExpoMenuViewProps } from './menu.js';
type Trigger = React.ComponentType<import('react-native').ViewProps & {
    enabled?: boolean;
}>;
type MenuColors = {
    systemLabel: string;
    systemSecondaryLabel: string;
    systemSecondarySurface: string;
};
type ComposeMenuProps = ExpoMenuViewProps & {
    ref?: React.Ref<{
        show(): void;
    }>;
};
export type ComposeMenuFactory = (compose: typeof import('@expo/ui/jetpack-compose'), systemColors: (dark: boolean) => MenuColors, modifiers?: Pick<typeof import('@expo/ui/jetpack-compose/modifiers'), 'toggleable' | 'selectableGroup'>) => React.ComponentType<ComposeMenuProps>;
export declare function loadComposeMenu(createMenu: ComposeMenuFactory, systemColors: (dark: boolean) => MenuColors): React.ComponentType<ComposeMenuProps> | undefined;
export declare function composeMenu(PressBoundary: Trigger, ...args: Parameters<ComposeMenuFactory>): React.ComponentType<ComposeMenuProps>;
export {};
//# sourceMappingURL=compose-menu.native.d.ts.map