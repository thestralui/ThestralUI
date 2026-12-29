declare const nextRequest: unique symbol;
type Downloader = {
    [nextRequest]?: number;
    prefetchImage?(url: string, id: number): Promise<boolean>;
    abortImagePrefetch?(id: number): void;
};
type Prefetch = (url: string, onRequestId?: (id: number) => void) => Promise<boolean>;
export declare function bindImageRequests<Host extends {
    prefetch: Prefetch;
    abortPrefetch?: (id: number) => void;
}>(Image: Host, RNImage: {
    prefetch: Prefetch;
}, download: () => Downloader | null | undefined): Host;
export {};
//# sourceMappingURL=nativeRequests.d.ts.map