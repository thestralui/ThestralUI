export type SelectMode = 'single' | 'multiple';
export type SelectSelection = string | string[];
export declare function normalizeSelectSelection(mode: SelectMode, value: SelectSelection | undefined): SelectSelection;
export declare function selectedValuesFromSelection(value: SelectSelection): string[];
export declare function toggleSelectedValue(mode: SelectMode, values: string[], itemValue: string): SelectSelection;
//# sourceMappingURL=selectionRules.d.ts.map