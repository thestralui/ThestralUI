type LoadImage = (uri: string, headers: Record<string, string>) => Promise<Blob>;
export declare function createImageRequests(loader: () => LoadImage | undefined): {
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
    prefetch: (url: string, onRequestId?: (id: number) => void) => Promise<boolean>;
    abortPrefetch: (id: number) => void | undefined;
    prefetchWithMetadata: (url: string) => Promise<boolean>;
    queryCache(urls: string[]): Promise<{
        [k: string]: "memory";
    }>;
};
export {};
//# sourceMappingURL=image-requests.d.ts.map