import { type MenuItem, type MenuWireItem } from './menuModel.js';
type MenuEvent = {
    nativeEvent: {
        id: string;
    };
};
type DeferredEvent = {
    nativeEvent: {
        id: string;
        request: string;
    };
};
export declare function useNativeMenu(items?: readonly MenuItem[]): {
    menuItems: MenuWireItem[];
    onMenuDisplay: ({ nativeEvent: { id } }: MenuEvent) => void;
    onMenuAction: ({ nativeEvent: { id } }: MenuEvent) => void | undefined;
    onMenuDeferred: ({ nativeEvent: { id, request } }: DeferredEvent) => Promise<void>;
};
export {};
//# sourceMappingURL=useNativeMenu.d.ts.map