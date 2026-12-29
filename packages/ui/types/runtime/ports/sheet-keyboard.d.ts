type SheetKeyboardHost = {
    Platform: {
        OS: string;
    };
    Keyboard: {
        dismiss(): void;
        metrics(): {
            height: number;
        } | null | undefined;
        addListener(event: 'keyboardWillShow' | 'keyboardWillHide' | 'keyboardDidShow' | 'keyboardDidHide', notify: (event: {
            endCoordinates: {
                height: number;
            };
        }) => void): {
            remove(): void;
        };
    };
};
export declare let createSheetKeyboard: (native: SheetKeyboardHost) => {
    observeKeyboard: (enabled: boolean, show: (height: number) => void, hide: () => void) => (() => void) | undefined;
    dismiss(afterDismiss?: () => void): void;
};
export declare function bindSheetKeyboard(host: {
    createSheetKeyboard: typeof createSheetKeyboard;
}): void;
export {};
//# sourceMappingURL=sheet-keyboard.d.ts.map