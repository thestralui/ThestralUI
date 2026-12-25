export type ChoiceInputProps = {
    type: 'checkbox' | 'radio';
    checked: boolean | 'indeterminate';
    control: HTMLElement | null;
    activation: React.MutableRefObject<boolean>;
    reset?: () => void;
    name?: string;
    form?: string;
    required?: boolean;
    disabled?: boolean;
    value?: string;
};
export declare function listenForReset(input: HTMLInputElement | HTMLSelectElement, reset: (event: Event) => void): (() => void) | undefined;
export declare function ChoiceInput({ checked, control, activation: activationRef, reset, ...props }: ChoiceInputProps): import("react").JSX.Element;
//# sourceMappingURL=choiceInput.d.ts.map