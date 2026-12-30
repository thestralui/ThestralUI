export declare let observeFieldsets: (frame: unknown, setFieldsetDisabled: (disabled: boolean) => void) => (() => void) | undefined;
export declare let focusRadio: (frame: unknown) => void;
export declare function bindRadioGroup(host: {
    observeFieldsets: typeof observeFieldsets;
    focusRadio: typeof focusRadio;
}): void;
//# sourceMappingURL=radio-group.d.ts.map