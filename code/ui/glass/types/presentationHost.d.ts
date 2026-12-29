import type { AlertRequest, DialogResult, PresentationActions, PresentationTypography, ShareRequest, ShareOption } from './presentationTypes.js';
export { getDirectShare } from './browserShare.js';
export declare function getSystemPresentation(): PresentationActions | undefined;
export declare function getWindowAlert(_request: AlertRequest, _dark: boolean, _actionColor?: string, _typography?: PresentationTypography, _kind?: 'alert' | 'actionSheet'): (() => Promise<DialogResult>) | undefined;
export declare function shareTextActions(_value: string): {};
export declare function shareOptions(request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>): ShareOption[];
//# sourceMappingURL=presentationHost.d.ts.map