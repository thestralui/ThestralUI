import type { ShareOption, ShareRequest, OpenAttachments } from '@thestralui/contracts/device/share';
export declare let shareImages: (request: ShareRequest, open: OpenAttachments) => ShareOption[];
export declare function bindShareImagesAndroid(host: {
    shareImages: typeof shareImages;
}): void;
//# sourceMappingURL=share-images.android.d.ts.map