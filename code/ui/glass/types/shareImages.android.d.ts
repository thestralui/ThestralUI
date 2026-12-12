import type { ShareOption, ShareRequest } from './presentationTypes.js';
type AttachmentRequest = {
    title?: string;
    message?: string;
    urls: string[];
    type: string;
    useInternalStorage: boolean;
    failOnCancel: boolean;
    excludedActivityTypes?: string[];
};
type OpenAttachments = (options: AttachmentRequest) => Promise<{
    success: boolean;
    dismissedAction?: boolean;
}>;
export declare function shareImages(request: ShareRequest, open?: OpenAttachments): ShareOption[];
export {};
//# sourceMappingURL=shareImages.android.d.ts.map