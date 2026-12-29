export declare let createImageRequests: (loader: () => ((uri: string, headers: Record<string, string>) => Promise<Blob>) | undefined) => {
    getSize: {
        (uri: string): Promise<{
            width: number;
            height: number;
        }>;
        (uri: string, success: (width: number, height: number) => void, failure?: (error: unknown) => void): void;
    };
    getSizeWithHeaders: {
        (uri: string, headers: Record<string, string>): Promise<{
            width: number;
            height: number;
        }>;
        (uri: string, headers: Record<string, string>, success: (width: number, height: number) => void, failure?: (error: unknown) => void): void;
    };
    prefetch(url: string, onRequestId?: (id: number) => void): Promise<boolean>;
    prefetchWithMetadata(url: string): Promise<boolean>;
    abortPrefetch(id: number): void;
    queryCache(urls: string[]): Promise<Record<string, 'memory'>>;
};
export declare function bindImageRequests(host: {
    createImageRequests: typeof createImageRequests;
}): void;
//# sourceMappingURL=image-requests.d.ts.map