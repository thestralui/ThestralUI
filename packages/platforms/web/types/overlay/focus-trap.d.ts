type FocusHost = NonNullable<ParentNode['parentElement']>;
type FocusDocument = FocusHost['ownerDocument'];
type FocusRef = {
    current: FocusHost | null;
};
type Scope = {
    container: FocusHost;
    trapped: boolean;
    ancestors: readonly FocusRef[];
};
export declare function registerScope(entry: Scope, lastFocused: FocusRef, noFocus: boolean, recoverOnEnable: boolean): () => void;
export declare function rememberFocus(container: FocusHost, opener: FocusHost | null): () => void;
export declare function hasVisibleFocus(container: FocusHost, current: FocusHost | null): current is FocusHost;
export declare function enterScope(container: FocusHost, previous: FocusHost | null, last: FocusRef): void;
export declare function observeTab(container: FocusHost, trapped: boolean, loop: boolean): () => void;
export declare function scopeDocument(container: FocusHost | null, current: () => FocusDocument | undefined): FocusDocument | undefined;
export declare function activeElement(doc: FocusDocument): FocusHost | null;
export declare function isActiveScope(container: FocusHost, trapping?: boolean): boolean;
export {};
//# sourceMappingURL=focus-trap.d.ts.map