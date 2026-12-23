import type { useControlTypography } from './useControlTypography.js';
export type PresentationTypography = Record<'title' | 'body' | 'label', ReturnType<typeof useControlTypography>['token']>;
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
    /** A local file URL or image data URL. Android sends the attachment through the optional react-native-share peer. */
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
export interface DialogRequest {
    title: string;
    message?: string;
    anchorID?: string;
    actions: readonly {
        id: string;
        title: string;
        role?: 'cancel' | 'destructive';
        disabled?: boolean;
    }[];
}
export interface AlertRequest extends DialogRequest {
    fields?: readonly {
        id: string;
        label?: string;
        placeholder?: string;
        value?: string;
        secure?: boolean;
    }[];
}
export interface DialogResult {
    /** Null when dismissed without activating a button. */
    action: string | null;
    values: Record<string, string>;
}
export interface PresentationActions {
    share(request: ShareRequest): Promise<ShareResult>;
    alert(request: AlertRequest): Promise<DialogResult>;
    actionSheet(request: DialogRequest): Promise<DialogResult>;
}
export type Presentation = {
    kind: 'share';
    request: ShareRequest;
    isActive: () => boolean;
    finish: (result: ShareResult) => void;
} | {
    kind: 'alert' | 'actionSheet';
    request: AlertRequest;
    finish: (result: DialogResult) => void;
};
export interface ShareOption {
    id: string;
    label: string;
    run(): Promise<ShareResult>;
}
//# sourceMappingURL=presentationTypes.d.ts.map