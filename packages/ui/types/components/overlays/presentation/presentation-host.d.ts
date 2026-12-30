import type { AlertRequest, DialogResult, PresentationActions, PresentationTypography, ShareRequest, ShareOption } from './presentation-types.js';
export { getDirectShare } from '../../../runtime/ports/share.js';
export declare function getSystemPresentation(): PresentationActions | undefined;
export declare function getWindowAlert(_request: AlertRequest, _dark: boolean, _actionColor?: string, _typography?: PresentationTypography, _kind?: 'alert' | 'actionSheet'): (() => Promise<DialogResult>) | undefined;
export declare function shareTextActions(_value: string): {};
export declare function shareOptions(request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>): ShareOption[];
//# sourceMappingURL=presentation-host.d.ts.map