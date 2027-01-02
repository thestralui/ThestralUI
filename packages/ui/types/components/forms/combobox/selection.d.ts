import { type SelectSelection } from '../select/select.model.js';
import type { Edit } from '../../control.types.js';
import type { Selection } from './combobox.types.js';
export declare function sameSelection(a: SelectSelection, b: SelectSelection): boolean;
export declare function useSelectionField<Target>(props: Edit & Selection, system: boolean): {
    readonly value: SelectSelection;
    readonly setValue: (next: SelectSelection) => void;
    readonly controlRef: import("react").RefObject<Target | null>;
    readonly groupProps: {
        'data-valid'?: '';
        'data-invalid'?: '';
        'data-touched'?: '';
        'data-dirty'?: '';
        'data-filled'?: '';
        'data-focused'?: '';
        'data-disabled'?: '';
        id: string | undefined;
        'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
        'aria-labelledby': string | undefined;
        'aria-describedby': string | undefined;
        'aria-label'?: string | undefined;
        accessibilityLabel?: string | undefined;
        accessibilityHint?: string | undefined;
        accessibilityState?: {
            disabled: true;
        } | undefined;
    };
    readonly editorProps: {
        'data-valid'?: '';
        'data-invalid'?: '';
        'data-touched'?: '';
        'data-dirty'?: '';
        'data-filled'?: '';
        'data-focused'?: '';
        'data-disabled'?: '';
        id: string | undefined;
        'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
        'aria-labelledby': string | undefined;
        'aria-describedby': string | undefined;
        'aria-label'?: string | undefined;
        accessibilityLabel?: string | undefined;
        accessibilityHint?: string | undefined;
        accessibilityState?: {
            disabled: true;
        } | undefined;
        name: string | undefined;
        disabled: boolean;
        readOnly: boolean;
        required: boolean | undefined;
        onFocus: () => void;
        onBlur: () => void;
    };
    readonly onFocus: () => void;
    readonly onBlur: () => void;
    readonly disabled: boolean;
    readonly readOnly: boolean;
    readonly inField: boolean;
    readonly values: string[];
    readonly mode: "multiple" | "single";
    readonly toggle: (id: string) => void;
};
//# sourceMappingURL=selection.d.ts.map