type ClipboardHost = {
    copy?(text: string): Promise<void>;
};
export declare function copySelection(text: string, host: ClipboardHost | undefined, nativeControlFailure: (control: string, reason: string) => void): Promise<void>;
export {};
//# sourceMappingURL=nativeClipboard.d.ts.map