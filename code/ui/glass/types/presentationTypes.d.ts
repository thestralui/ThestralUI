import type { ShareRequest, ShareResult } from './contracts/share.js';
export type { ShareRequest, ShareResult, ShareOption } from './contracts/share.js';
import type { AlertRequest, DialogRequest, DialogResult } from './contracts/presentations.js';
export type { AlertRequest, DialogRequest, DialogResult } from './contracts/presentations.js';
import type { useControlTypography } from './useControlTypography.js';
export type PresentationTypography = Record<'title' | 'body' | 'label', ReturnType<typeof useControlTypography>['token']>;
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
//# sourceMappingURL=presentationTypes.d.ts.map