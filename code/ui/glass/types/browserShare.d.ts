import type { ShareRequest, ShareOption, ShareResult } from './contracts/share.js';
export declare function getDirectShare(_request: ShareRequest): (() => Promise<ShareResult>) | undefined;
export declare function shareOptions(request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>, browser: Pick<Navigator, 'share' | 'clipboard'>): ShareOption[];
//# sourceMappingURL=browserShare.d.ts.map