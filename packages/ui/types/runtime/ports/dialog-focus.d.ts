export declare let focusLeftDialog: (current: unknown, next: unknown) => boolean;
export declare let containsDialogTrigger: (trigger: unknown, target: unknown) => boolean;
export declare let returnDialogFocus: (host: unknown) => void;
export declare function bindDialogFocus(host: {
    focusLeftDialog: typeof focusLeftDialog;
    containsDialogTrigger: typeof containsDialogTrigger;
    returnDialogFocus: typeof returnDialogFocus;
}): void;
//# sourceMappingURL=dialog-focus.d.ts.map