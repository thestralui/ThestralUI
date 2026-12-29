export interface ShareRequest {
    /** Android opens the system chooser by default. Set false to preview items first. */
    direct?: boolean;
    /** testID of the originating view or navigation item, used for iPad popovers. */
    anchorID?: string;
    title?: string;
    /** Mail subject for text and image shares on iOS. Defaults to the title.
     * An empty subject leaves the item and its preview entirely to UIKit. */
    iosSubject?: string;
    items: readonly ({
        type: 'text';
        value: string;
    } | {
        type: 'url';
        value: string;
        /** Supplies the system share preview on iOS. Artwork uses a local file or image data URL. */
        preview?: {
            title: string;
            imageURL?: string;
        };
    }
    /** A local file URL or image data URL. Android needs an attachment opener. */
     | {
        type: 'image';
        value: string;
        name?: string;
    })[];
    excludedActivityTypes?: readonly string[];
    shareLabel?: string;
    cancelLabel?: string;
    copyLabel?: string;
}
export interface ShareResult {
    completed: boolean;
    activityType: string | null;
}
export interface ShareOption {
    id: string;
    label: string;
    run(): Promise<ShareResult>;
}
export interface Sharing {
    shareOptions(request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>): ShareOption[];
    getDirectShare(request: ShareRequest, dark?: boolean, isMounted?: () => boolean): (() => Promise<ShareResult>) | undefined;
}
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
//# sourceMappingURL=share.d.ts.map