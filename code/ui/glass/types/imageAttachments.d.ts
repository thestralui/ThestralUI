import type { ShareOption, ShareRequest } from './contracts/share.js';
export type AttachmentRequest = {
    title?: string;
    message?: string;
    urls: string[];
    type: string;
    useInternalStorage: boolean;
    failOnCancel: boolean;
    excludedActivityTypes?: string[];
};
export type OpenAttachments = (options: AttachmentRequest) => Promise<{
    success: boolean;
    dismissedAction?: boolean;
}>;
export declare function shareImages(request: ShareRequest, open: OpenAttachments): ShareOption[];
//# sourceMappingURL=imageAttachments.d.ts.map