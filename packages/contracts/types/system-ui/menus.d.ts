import type { ComponentType, ReactNode } from 'react';
export interface MenuAction {
    id: string;
    title: string;
    image?: number | string | {
        uri: string;
    };
    symbol?: {
        name: string;
        weight?: string;
        scale?: 'small' | 'medium' | 'large';
        hierarchicalColor?: string;
        paletteColors?: string[];
    };
    radio?: boolean;
    state?: 'on' | 'off' | 'mixed';
    preventCloseOnSelect?: boolean;
    attributes?: {
        destructive?: boolean;
        disabled?: boolean;
        hidden?: boolean;
    };
    subactions?: MenuAction[];
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?(open: boolean): void;
    displayInline?: boolean;
}
export interface MenuViewProps {
    actions: MenuAction[];
    submenuPath?: string[];
    onSubmenuChange?(event: {
        nativeEvent: {
            path: string[];
        };
    }): void;
    open?: boolean;
    defaultOpen?: boolean;
    dir?: 'ltr' | 'rtl';
    colorScheme?: 'light' | 'dark';
    title?: string;
    shouldOpenOnLongPress?: boolean;
    preview?: ReactNode;
    triggerStyle?: unknown;
    onPressAction?(event: {
        nativeEvent: {
            event: string;
        };
    }): void;
    onOpenMenu?(): void;
    onCloseMenu?(): void;
    children?: ReactNode;
}
export type MenuRenderer = ComponentType<MenuViewProps>;
export type NativeMenuModule<Part = ComponentType<Record<string, unknown>>> = {
    Root: Part;
    Trigger: Part;
    Content: Part;
    Item: Part;
    ItemTitle: Part;
    ItemSubtitle: Part;
    ItemIcon: Part;
    ItemImage: Part;
    ItemIndicator: Part;
    Group: Part;
    Label: Part;
    Separator: Part;
    Sub: Part;
    SubTrigger: Part;
    SubContent: Part;
    CheckboxItem: Part;
    Preview?: Part;
    Auxiliary?: Part;
};
/**
 * A native implementation for ThestralUI Menu and ContextMenu compound components.
 * Register one adapter before the first native menu renders.
 */
export type NativeMenuAdapter<Part = ComponentType<Record<string, unknown>>> = {
    name: string;
    Menu: NativeMenuModule<Part>;
    ContextMenu: NativeMenuModule<Part>;
};
//# sourceMappingURL=menus.d.ts.map