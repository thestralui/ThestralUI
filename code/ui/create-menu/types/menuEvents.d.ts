type MenuItem = NonNullable<ParentNode['parentElement']>;
type Owner = MenuItem['ownerDocument'];
export declare function trackMenuInput(page: Owner, isUsingKeyboardRef: {
    current: boolean;
}): () => void;
export declare function observeDragEnd(content: MenuItem | null, reset: () => void): () => void;
export declare function observeAnchorScroll(view: NonNullable<Owner['defaultView']>, getContent: () => MenuItem | null, getReference: () => unknown, dismiss: () => void): () => void;
export declare function dispatchSelection(menuItemEl: MenuItem, type: string, onSelect?: (event: Event) => void): CustomEvent<unknown>;
export declare function beforeSelection(item: MenuItem, start: () => void, dispatch: (target: MenuItem, event: CustomEvent) => void): void;
export {};
//# sourceMappingURL=menuEvents.d.ts.map