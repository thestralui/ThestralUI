export declare function canValidateInput(input: any): input is {
    disabled?: boolean;
    willValidate?: boolean;
    validity: ValidityState;
    validationMessage: string;
    setCustomValidity: (message: string) => void;
};
export declare function isEligibleInput(input: any, formElement: HTMLFormElement | null): boolean;
export declare function observeReset(owner: HTMLFormElement, reset: () => void): () => void;
//# sourceMappingURL=formControl.d.ts.map