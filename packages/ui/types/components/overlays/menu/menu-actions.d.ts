import type { ReactNode } from 'react';
export type Action = {
    id: string;
    title: string;
    image?: unknown;
    state?: 'on' | 'off' | 'mixed';
    attributes?: {
        hidden?: boolean;
        disabled?: boolean;
        destructive?: boolean;
    };
    subactions?: Action[];
    displayInline?: boolean;
};
export type MenuProps = {
    title?: string;
    actions: Action[];
    submenuPath?: string[];
    onSubmenuChange?: (event: {
        nativeEvent: {
            path: string[];
        };
    }) => void;
    children?: ReactNode;
    dir?: 'ltr' | 'rtl';
    colorScheme?: 'light' | 'dark';
    shouldOpenOnLongPress?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenMenu?: () => void;
    onCloseMenu?: () => void;
    onPressAction?: (event: {
        nativeEvent: {
            event: string;
        };
    }) => void;
};
export declare function menuActions(actions: Action[], select?: (id: string) => void): {
    entries: object[];
    enabled: Set<string>;
};
//# sourceMappingURL=menu-actions.d.ts.map