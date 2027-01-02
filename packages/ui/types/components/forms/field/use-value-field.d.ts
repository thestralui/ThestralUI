import { type ComponentRef } from 'react';
import type { Edit, Value } from '../../control.types.js';
import type { Input } from '../input/input.skin.js';
type Binding<T> = Value<T> & Partial<Edit>;
type Options<T> = {
    /** Input registers its own focus target. Only a value editor supplies form validity. */
    input?: 'value' | 'draft';
    /** Project the stored value onto the current options or bounds without reporting an edit. */
    resolve?: (value: T) => T;
    onAccept?: (value: T) => void;
    equals?: (a: T, b: T) => boolean;
};
/** One submitted value, independent of any drafts or nested host editors. */
export declare function useValueField<T, Target = ComponentRef<typeof Input>>(props: Binding<T>, empty: T, { input, resolve, onAccept, equals }?: Options<T>): {
    value: T;
    setValue: (next: T) => void;
    controlRef: import("react").RefObject<Target | null>;
    groupProps: {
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
        'aria-label': string | undefined;
        accessibilityHint: undefined;
    } | {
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
        accessibilityLabel: string | undefined;
        accessibilityHint: string | undefined;
        accessibilityState: {
            disabled: true;
        } | undefined;
    };
    editorProps: {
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
        'aria-label': string | undefined;
        accessibilityHint: undefined;
        name: string | undefined;
        disabled: boolean;
        readOnly: boolean;
        required: boolean | undefined;
        onFocus: () => void;
        onBlur: () => void;
    } | {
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
        accessibilityLabel: string | undefined;
        accessibilityHint: string | undefined;
        accessibilityState: {
            disabled: true;
        } | undefined;
        name: string | undefined;
        disabled: boolean;
        readOnly: boolean;
        required: boolean | undefined;
        onFocus: () => void;
        onBlur: () => void;
    };
    onFocus: () => void;
    onBlur: () => void;
    disabled: boolean;
    readOnly: boolean;
    inField: boolean;
};
export {};
//# sourceMappingURL=use-value-field.d.ts.map