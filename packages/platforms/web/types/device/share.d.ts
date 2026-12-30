import type { ShareRequest, ShareOption, ShareResult } from '@thestralui/contracts/device/share';
export declare function getDirectShare(_request: ShareRequest): (() => Promise<ShareResult>) | undefined;
export declare function shareOptions(request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>): ShareOption[];
//# sourceMappingURL=share.d.ts.map