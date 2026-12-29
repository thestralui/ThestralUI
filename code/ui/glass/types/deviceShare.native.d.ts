import type { ShareRequest, ShareResult, ShareOption } from './contracts/share.js';
import type { AlertRequest, DialogResult } from './contracts/presentations.js';
interface ShareHost {
    share?(request: ShareRequest): Promise<ShareResult>;
    shareText?(title: string | null, message: string, excluded: readonly string[]): Promise<ShareResult>;
}
export declare function createSharing(platform: () => string, resolve: () => ShareHost | undefined, getWindowAlert: (request: AlertRequest, dark: boolean) => (() => Promise<DialogResult>) | undefined, shareImages: (request: ShareRequest) => ShareOption[], nativeControlFailure: (control: string, reason: string) => void): {
    getDirectShare: (source: ShareRequest, dark?: boolean, isMounted?: () => boolean) => (() => Promise<ShareResult>) | undefined;
    shareOptions: (request: ShareRequest) => ShareOption[];
};
export {};
//# sourceMappingURL=deviceShare.native.d.ts.map