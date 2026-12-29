export declare function canValidateInput(input: any): input is {
    disabled?: boolean;
    willValidate?: boolean;
    validity: ValidityState;
    validationMessage: string;
    setCustomValidity: (message: string) => void;
};
export declare function isEligibleInput(input: any, formElement: HTMLFormElement | null): boolean;
export declare function observeReset(owner: HTMLFormElement, reset: () => void): () => void;
export declare function isDisabledInput(input: HTMLInputElement | undefined): boolean | undefined;
export declare function shouldValidateInput(input: {
    willValidate?: boolean;
}): boolean;
export declare function inputError(input: {
    validationMessage: string;
}): string;
export declare function hasMissingValue(input: {
    validity: ValidityState;
}): boolean;
export declare function readValidity(input: {
    validity: ValidityState;
}): {
    valid: boolean;
    badInput: boolean;
    customError: boolean;
    patternMismatch: boolean;
    rangeOverflow: boolean;
    rangeUnderflow: boolean;
    stepMismatch: boolean;
    tooLong: boolean;
    tooShort: boolean;
    typeMismatch: boolean;
    valueMissing: boolean;
};
export declare function clearInputError(input: HTMLInputElement, message: string, formElement: HTMLFormElement | null): void;
export declare function setInputError(input: unknown, message: string): boolean;
export declare function restoredText(input: HTMLInputElement | HTMLTextAreaElement | null | undefined): string | undefined;
//# sourceMappingURL=formControl.d.ts.map