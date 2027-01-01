import type { ComponentRef, FocusEvent } from 'react';
import type { ControlProps, SystemFieldProps } from './input-control-types.js';
export declare function useSystemField<Value>(props: ControlProps<Value> & SystemFieldProps): {
    disabled: boolean | undefined;
    onValueChange(value: Value): void;
    aria: {
        'aria-label': string;
        'aria-labelledby': string | undefined;
        'aria-describedby': string | undefined;
        'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
    };
    widget: {
        'data-valid'?: '';
        'data-invalid'?: '';
        'data-touched'?: '';
        'data-dirty'?: '';
        'data-filled'?: '';
        'data-focused'?: '';
        'data-disabled'?: '';
        'aria-label': string;
        'aria-labelledby': string | undefined;
        'aria-describedby': string | undefined;
        'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
        id: string | undefined;
        'data-testid': string | undefined;
        ref: (node: HTMLSpanElement | null) => (() => void) | undefined;
        onFocus: () => void;
        onBlur(event: FocusEvent<ComponentRef<'span'>>): void;
    };
    group: {
        'data-valid'?: '';
        'data-invalid'?: '';
        'data-touched'?: '';
        'data-dirty'?: '';
        'data-filled'?: '';
        'data-focused'?: '';
        'data-disabled'?: '';
        'aria-label': string;
        'aria-labelledby': string | undefined;
        'aria-describedby': string | undefined;
        'aria-invalid': "false" | "grammar" | "spelling" | "true" | boolean | undefined;
        id: string | undefined;
        'data-testid': string | undefined;
        ref: (node: HTMLSpanElement | null) => (() => void) | undefined;
        onFocus: () => void;
        onBlur(event: FocusEvent<ComponentRef<'span'>>): void;
        'aria-disabled': boolean | undefined;
        tabIndex: number | undefined;
    };
};
//# sourceMappingURL=use-system-field.d.ts.map