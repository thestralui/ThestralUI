import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls';
type Downloader = {
    prefetchImage?(url: string, id: number): Promise<boolean>;
    abortImagePrefetch?(id: number): void;
};
type Prefetch = (url: string, onRequestId?: (id: number) => void) => Promise<boolean>;
export declare function bindImageRequests<Host extends {
    prefetch: Prefetch;
    abortPrefetch?: (id: number) => void;
}>(Image: Host, RNImage: {
    prefetch: Prefetch;
}, download: () => Downloader | null | undefined, owner: BridgeOwner): Host;
export {};
//# sourceMappingURL=image-requests.d.ts.map