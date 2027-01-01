export declare function autofillField(hint: string): string;
export declare const contentTypes: Map<string, string>;
export type EditEvent = {
    nativeEvent: {
        type: 'beforeinput' | 'compositionstart' | 'compositionupdate' | 'compositionend';
        stepContext: string;
        data: string;
        range: {
            start: number;
            end: number;
        };
    };
};
export declare const editHandlers: {
    readonly beforeinput: 'onBeforeInput';
    readonly compositionstart: 'onCompositionStart';
    readonly compositionupdate: 'onCompositionUpdate';
    readonly compositionend: 'onCompositionEnd';
};
export type EditorCallbacks = Partial<Record<(typeof editHandlers)[keyof typeof editHandlers], (event: EditEvent & {
    type: string;
    data: string;
}) => void>>;
type EditorProps = {
    value?: string;
    testID?: string;
    'aria-label'?: string;
    accessibilityLabel?: string;
    disabled?: boolean;
    placeholder?: string;
    autoFocus?: boolean;
    autoCorrect?: boolean;
    spellCheck?: boolean;
    showSoftInputOnFocus?: boolean;
    disableFullscreenUI?: boolean;
    readOnly?: boolean;
    selectTextOnFocus?: boolean;
    secureTextEntry?: boolean;
    caretHidden?: boolean;
    inputMode?: string;
    keyboardType?: string;
    textContentType?: string;
    autoComplete?: string;
    importantForAutofill?: string;
};
export declare function editorConfiguration(props: EditorProps, { android, binding, textEventCount, lastAccepted, label, fieldLabel, focusOnMount, scheme, }: {
    android: boolean;
    binding: string;
    textEventCount: number;
    lastAccepted: string;
    label: string | undefined;
    fieldLabel: string | undefined;
    focusOnMount: boolean;
    scheme?: string | null;
}): {
    kind: string;
    stepContext: string;
    textEventCount: number;
    value: string;
    testID: string | undefined;
    label: string | undefined;
    floatingLabel: string | undefined;
    type?: string | undefined;
    inlineLabel?: boolean | undefined;
    disabled: boolean;
    placeholder: string | undefined;
    autoFocus: boolean;
    autoCorrect: boolean | undefined;
    spellCheck: boolean | undefined;
    showSoftInputOnFocus: boolean | undefined;
    disableFullscreenUI: boolean | undefined;
    readOnly: boolean | undefined;
    selectTextOnFocus: boolean | undefined;
    secureTextEntry: boolean | undefined;
    caretHidden: boolean | undefined;
    keyboardType: string | undefined;
    textContentType: string | undefined;
    autoComplete: string | undefined;
    dark: boolean;
} | {
    kind: string;
    stepContext: string;
    textEventCount: number;
    value: string;
    testID: string | undefined;
    label: string | undefined;
    floatingLabel: string | undefined;
    type?: string | undefined;
    inlineLabel?: boolean | undefined;
    disabled: boolean;
    placeholder: string | undefined;
    autoFocus: boolean;
    autoCorrect: boolean | undefined;
    spellCheck: boolean | undefined;
    showSoftInputOnFocus: boolean | undefined;
    disableFullscreenUI: boolean | undefined;
    readOnly: boolean | undefined;
    selectTextOnFocus: boolean | undefined;
    secureTextEntry: boolean | undefined;
    caretHidden: boolean | undefined;
    keyboardType: string | undefined;
    textContentType: string | undefined;
    autoComplete: string | undefined;
    scheme: string | null | undefined;
};
export declare function registerSystemEditor(host: object, dismiss: () => void): {
    onFocus(): void;
    onBlur: () => void;
    unregister(): void;
};
export {};
//# sourceMappingURL=text-input.d.ts.map