export type BrowserWindow = HTMLHtmlElement extends {
    ownerDocument: {
        defaultView: infer Host;
    };
} ? NonNullable<Host> : never;
export declare function getBrowserWindow(): BrowserWindow | undefined;
type MatchMedia = BrowserWindow extends {
    matchMedia: infer Match;
} ? Match : never;
export declare function getBrowserMatchMedia(): MatchMedia | undefined;
export {};
//# sourceMappingURL=browserMedia.d.ts.map