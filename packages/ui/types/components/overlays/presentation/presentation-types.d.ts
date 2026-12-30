import type { ShareRequest, ShareResult } from '@thestralui/contracts/device/share';
export type { ShareRequest, ShareResult, ShareOption, } from '@thestralui/contracts/device/share';
import type { AlertRequest, DialogRequest, DialogResult } from '@thestralui/contracts/system-ui/presentations';
export type { AlertRequest, DialogRequest, DialogResult, } from '@thestralui/contracts/system-ui/presentations';
import type { useControlTypography } from '../../../styling/typography/useControlTypography.js';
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
//# sourceMappingURL=presentation-types.d.ts.map