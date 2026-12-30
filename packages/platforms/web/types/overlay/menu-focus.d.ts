type Host = NonNullable<ParentNode['parentElement']>;
export declare function menuDirection(node: unknown): "ltr" | "rtl" | undefined;
export declare function menuOpener(): Host['ownerDocument']['activeElement'];
export declare function observePendingMenu(node: unknown, dismiss: (event: KeyboardEvent | PointerEvent) => void): () => void;
export declare function isMenuAnchor(node: unknown): node is Host;
export declare function focusMenuCommand(node: unknown): void;
export declare function menuTriggerContains(host: unknown, target: unknown): boolean | undefined;
export declare function menuTriggerOrder(first: unknown, second: unknown): -1 | 1;
export declare function menuKeyTarget(host: unknown, target: unknown): {
    own: boolean;
    opensSubmenu: boolean;
};
export declare function restoreMenuTrigger(host: unknown, released: () => void): void;
export {};
//# sourceMappingURL=menu-focus.d.ts.map