export type BrowserWindow = NonNullable<HTMLHtmlElement['ownerDocument']['defaultView']>;
export declare function getBrowserWindow(): BrowserWindow | undefined;
export declare function getBrowserMatchMedia(): (((query: string) => MediaQueryList) & typeof matchMedia) | undefined;
//# sourceMappingURL=browserMedia.d.ts.map