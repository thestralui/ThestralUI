import type { ShareRequest, ShareOption, ShareResult } from '@thestralui/contracts/device/share';
export declare let getDirectShare: (request: ShareRequest) => (() => Promise<ShareResult>) | undefined;
export declare let shareOptions: (request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>) => ShareOption[];
export declare function bindShare(host: {
    getDirectShare: typeof getDirectShare;
    shareOptions: typeof shareOptions;
}): void;
//# sourceMappingURL=share.d.ts.map