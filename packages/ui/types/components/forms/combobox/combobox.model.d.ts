export type Suggestion = {
    value: string;
    label: string;
    disabled?: boolean;
    testID?: string;
    keywords?: readonly string[];
};
export declare function suggestionIndex(options: readonly Suggestion[], strict?: boolean): Map<string, Suggestion>;
export declare function filterSuggestions(options: Map<string, Suggestion>, query: string, locale?: string): {
    value: string;
    label: string;
    disabled?: boolean;
    testID?: string;
    keywords?: readonly string[];
    id: string;
}[];
//# sourceMappingURL=combobox.model.d.ts.map