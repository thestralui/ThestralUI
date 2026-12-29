type MenuItem = NonNullable<ParentNode['parentElement']>;
type Owner = MenuItem['ownerDocument'];
type Anchor = NonNullable<ReturnType<Owner['querySelector']>>;
export declare function trackMenuInput(isUsingKeyboardRef: {
    current: boolean;
}): (() => void) | undefined;
export declare function observeDragEnd(content: MenuItem | null, reset: () => void): () => void;
export declare function observeAnchorScroll(getContent: () => MenuItem | null, getReference: () => unknown, dismiss: () => void): (() => void) | undefined;
export declare function dispatchSelection(menuItemEl: MenuItem, type: string, onSelect?: (event: Event) => void): CustomEvent<unknown>;
export declare function beforeSelection(item: MenuItem, start: () => void, dispatch: (target: MenuItem, event: CustomEvent) => void): void;
export declare function focusFirst(candidates: MenuItem[], options: FocusOptions & {
    focusVisible?: boolean;
}): void;
export declare function isVisibleCommand(node: MenuItem): boolean;
export declare function selectionEvent(type: string, target: unknown): Event;
export declare function activeMenuItem(host: unknown): Anchor | null | undefined;
export declare function commandLabel(host: unknown): string | undefined;
export declare function focusCommand(host: unknown, options?: FocusOptions & {
    focusVisible?: boolean;
}): void;
export declare function focusMatch(host: unknown): void;
export declare function menuKeyOrigin(target: MenuItem, panel: unknown): {
    inside: boolean;
    editing: boolean;
    frame: boolean;
};
export declare function menuContains(host: unknown, target: unknown): boolean;
export declare function nestedCommand(event: unknown): boolean | null;
export declare function clickCommand(host: unknown): void;
export declare function movedIntoPanel(host: unknown, target: unknown): 0 | boolean | undefined;
export declare function commandBounds(host: unknown): DOMRect | undefined;
export declare function submenuSide(host: unknown): string | undefined;
export declare function focusVisibleCommand(host: unknown): boolean;
export declare function focusSubmenu(host: unknown): void;
export {};
//# sourceMappingURL=menuEvents.d.ts.map