type Field = React.ComponentRef<'input'>;
type Group = React.ComponentRef<'div'>;
export declare function blurSearch(field: Field | null): void;
export declare function focusVisibleSearch(field: Field | null): false | undefined;
export declare function restoreSearch(group: Group | null): void;
export declare function isSearchTarget(group: Group | null, target: React.SyntheticEvent['target']): boolean;
export declare function containsSearchFocus(group: Group, target: React.FocusEvent['relatedTarget']): boolean;
export declare function containsLinkSelection(link: React.ComponentRef<'span'>): boolean;
export declare function revealTab(node: unknown): void;
export declare function isTabAnchor(node: unknown): boolean;
export {};
//# sourceMappingURL=navigation-focus.d.ts.map