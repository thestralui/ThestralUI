import type { ComponentRef, FunctionComponent, RefObject, SyntheticEvent } from 'react';
export declare let ChoiceInput: FunctionComponent<{
    type: 'checkbox' | 'radio';
    checked: boolean | 'indeterminate';
    control: ComponentRef<'span'> | null;
    activation: RefObject<boolean>;
    reset?: () => void;
    name?: string;
    form?: string;
    required?: boolean;
    disabled?: boolean;
    value?: string;
}>;
export declare let listenForReset: (input: ComponentRef<'input'> | ComponentRef<'select'>, reset: (event: SyntheticEvent['nativeEvent']) => void) => (() => void) | undefined;
export declare function bindChoice(host: {
    ChoiceInput: typeof ChoiceInput;
    listenForReset: typeof listenForReset;
}): void;
//# sourceMappingURL=choice.d.ts.map