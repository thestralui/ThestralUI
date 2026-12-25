export declare function hasDocument(): boolean;
export declare function getRootDocument(): Document;
export declare function supportsTextDecoration(): boolean;
export declare function getIdleCallbacks(): {
    request: ((callback: IdleRequestCallback, options?: IdleRequestOptions) => number) & typeof requestIdleCallback;
    cancel: ((handle: number) => void) & typeof cancelIdleCallback;
} | undefined;
//# sourceMappingURL=browserCapabilities.d.ts.map