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
export declare function useNativeMenu(items?: readonly MenuItem[], onCommit?: () => void, singleSelection?: boolean): {
    onCommit?: (() => void) | undefined;
    menuItems: string | MenuWireItem[];
    onMenuDisplay: ({ nativeEvent: { id } }: MenuEvent) => void;
    onMenuDismiss: () => void;
    onMenuAction: ({ nativeEvent: { id } }: MenuEvent) => void | undefined;
    onMenuDeferred: ({ nativeEvent: { id, request } }: DeferredEvent) => Promise<void>;
};
export {};
//# sourceMappingURL=useNativeMenu.d.ts.map