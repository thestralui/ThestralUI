type ClipboardHost = {
    copy?(text: string): Promise<void>;
};
export declare let copySelection: (text: string, host: ClipboardHost | undefined, nativeControlFailure: (control: string, reason: string) => void) => Promise<void>;
export declare function bindDeviceClipboard(host: {
    copySelection: typeof copySelection;
}): void;
export {};
//# sourceMappingURL=device-clipboard.d.ts.map