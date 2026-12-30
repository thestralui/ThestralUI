/** IDs identify siblings across updates, including items returned by a deferred loader. */
export type MenuItem = {
    type?: 'action';
    id: string;
    title: string;
    systemImage?: string;
    destructive?: boolean;
    disabled?: boolean;
    state?: 'off' | 'on' | 'mixed';
    onPress: () => void;
} | {
    type: 'section' | 'group' | 'submenu';
    id: string;
    title?: string;
    systemImage?: string;
    items: readonly MenuItem[];
} | {
    type: 'deferred';
    id: string;
    load: () => readonly MenuItem[] | Promise<readonly MenuItem[]>;
};
export type MenuWireItem = {
    identifier: string;
    type: NonNullable<MenuItem['type']>;
    id: string;
    title?: string;
    systemImage?: string;
    destructive?: boolean;
    disabled?: boolean;
    state?: 'off' | 'on' | 'mixed';
    items?: MenuWireItem[];
};
export declare function createMenuModel(items: readonly MenuItem[], snapshot: string): {
    snapshot: string;
    items: MenuWireItem[];
    select: (id: string) => void | undefined;
    cancelLoads: () => void;
    load(id: string, request: string): Promise<MenuWireItem[]>;
};
//# sourceMappingURL=menu.model.d.ts.map