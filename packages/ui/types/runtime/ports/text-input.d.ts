export declare let autofillField: (hint: string) => string;
export declare let contentTypes: Map<string, string>;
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
export declare let editHandlers: {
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
export declare let editorConfiguration: (props: EditorProps, context: {
    android: boolean;
    binding: string;
    textEventCount: number;
    lastAccepted: string;
    label: string | undefined;
    fieldLabel: string | undefined;
    focusOnMount: boolean;
    scheme?: string | null;
}) => Omit<EditorProps, 'accessibilityLabel' | 'aria-label' | 'importantForAutofill'> & {
    kind: string;
    stepContext: string;
    textEventCount: number;
    value: string;
    label: string | undefined;
    floatingLabel: string | undefined;
    inlineLabel?: boolean;
    disabled: boolean;
    autoFocus: boolean;
} & ({
    dark: boolean;
} | {
    scheme: string | null | undefined;
});
export declare let registerSystemEditor: (host: object, dismiss: () => void) => {
    onFocus(): void;
    onBlur(): void;
    unregister(): void;
};
export declare function bindTextInput(host: {
    registerSystemEditor: typeof registerSystemEditor;
    autofillField: typeof autofillField;
    contentTypes: typeof contentTypes;
    editHandlers: typeof editHandlers;
    editorConfiguration: typeof editorConfiguration;
}): void;
export {};
//# sourceMappingURL=text-input.d.ts.map