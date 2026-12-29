type Field = React.ComponentRef<'input'>;
type Group = React.ComponentRef<'div'>;
export declare let blurSearch: (field: Field | null) => void;
export declare let focusVisibleSearch: (field: Field | null) => false | undefined;
export declare let restoreSearch: (group: Group | null) => void;
export declare let isSearchTarget: (group: Group | null, target: React.SyntheticEvent['target']) => boolean;
export declare let containsSearchFocus: (group: Group, target: React.FocusEvent['relatedTarget']) => boolean;
export declare let containsLinkSelection: (link: React.ComponentRef<'span'>) => boolean;
export declare function bindNavigationFocus(host: {
    blurSearch: typeof blurSearch;
    focusVisibleSearch: typeof focusVisibleSearch;
    restoreSearch: typeof restoreSearch;
    isSearchTarget: typeof isSearchTarget;
    containsSearchFocus: typeof containsSearchFocus;
    containsLinkSelection: typeof containsLinkSelection;
}): void;
export {};
//# sourceMappingURL=navigation-focus.d.ts.map