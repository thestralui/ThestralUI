export type Downloader = {
    prefetchImage?(url: string, id: number): Promise<boolean>;
    abortImagePrefetch?(id: number): void;
};
export type ImageRequests = {
    prefetch(url: string, onRequestId?: (id: number) => void): Promise<boolean>;
    abortPrefetch?(id: number): void;
};
//# sourceMappingURL=device-image-requests.d.ts.map