import type { ComponentRef } from 'react';
export declare let selectField: (host: unknown) => ComponentRef<'select'> | null;
export declare let restoreSelection: (field: ComponentRef<'select'>, selected: readonly string[]) => boolean;
export declare let selectedLabel: (field: ComponentRef<'select'>) => string | undefined;
export declare let observeSelectedText: (host: unknown) => (() => void) | undefined;
export declare let selectValue: (field: ComponentRef<'select'>, multiple: boolean | undefined) => string | string[];
export declare function bindSelectField(host: {
    selectField: typeof selectField;
    restoreSelection: typeof restoreSelection;
    selectedLabel: typeof selectedLabel;
    observeSelectedText: typeof observeSelectedText;
    selectValue: typeof selectValue;
}): void;
//# sourceMappingURL=select-field.d.ts.map