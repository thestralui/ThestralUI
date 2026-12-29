export type CheckedState = boolean | 'indeterminate';
export declare function isIndeterminate(checked?: CheckedState): checked is 'indeterminate';
export declare function getState(checked: CheckedState): "checked" | "indeterminate" | "unchecked";
export declare function nextChecked(checked: CheckedState): checked is "indeterminate" | false;
//# sourceMappingURL=checkbox.model.d.ts.map