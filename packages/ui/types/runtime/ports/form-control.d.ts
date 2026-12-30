import type { ComponentRef } from 'react';
export declare let canValidateInput: (input: unknown) => input is {
    disabled?: boolean;
    willValidate?: boolean;
    validity: ComponentRef<'input'>['validity'];
    validationMessage: string;
    setCustomValidity: (message: string) => void;
};
export declare let isEligibleInput: (input: unknown, formElement: ComponentRef<'form'> | null) => boolean;
export declare let observeReset: (owner: ComponentRef<'form'>, reset: () => void) => () => void;
export declare let isDisabledInput: (input: ComponentRef<'input'> | undefined) => boolean | undefined;
export declare let shouldValidateInput: (input: {
    willValidate?: boolean;
}) => boolean;
export declare let inputError: (input: {
    validationMessage: string;
}) => string;
export declare let hasMissingValue: (input: {
    validity: ComponentRef<'input'>['validity'];
}) => boolean;
export declare let readValidity: (input: {
    validity: ComponentRef<'input'>['validity'];
}, state: {
    -readonly [K in keyof ComponentRef<'input'>['validity']]: boolean | null;
}) => Readonly<ComponentRef<'input'>['validity']>;
export declare let clearInputError: (input: ComponentRef<'input'>, message: string, formElement: ComponentRef<'form'> | null) => void;
export declare let setInputError: (input: unknown, message: string) => boolean;
export declare let restoredText: (input: ComponentRef<'input'> | ComponentRef<'textarea'> | null | undefined) => string | undefined;
export declare function bindFormControl(host: {
    canValidateInput: typeof canValidateInput;
    isEligibleInput: typeof isEligibleInput;
    observeReset: typeof observeReset;
    isDisabledInput: typeof isDisabledInput;
    shouldValidateInput: typeof shouldValidateInput;
    inputError: typeof inputError;
    hasMissingValue: typeof hasMissingValue;
    readValidity: typeof readValidity;
    clearInputError: typeof clearInputError;
    setInputError: typeof setInputError;
    restoredText: typeof restoredText;
}): void;
//# sourceMappingURL=form-control.d.ts.map