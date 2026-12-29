export interface CancellationSignal {
    readonly aborted: boolean;
    addEventListener(event: 'abort', onAbort: () => void): void;
}
export interface AbortError extends Error {
}
export declare let createCancellation: () => {
    signal: CancellationSignal;
    abort(): void;
};
export declare let AbortError: new (message?: string) => AbortError;
export declare function bindRuntimeCancellation(host: {
    createCancellation: typeof createCancellation;
    AbortError: typeof AbortError;
}): void;
//# sourceMappingURL=cancellation.d.ts.map