import type { AlertRequest, DialogResult, PresentationActions, PresentationTypography, ShareOption, ShareRequest } from './presentationTypes.js';
export declare function getSystemPresentation(): PresentationActions | undefined;
export declare function getWindowAlert(request: AlertRequest, dark: boolean, actionColor?: string, typography?: PresentationTypography): (() => Promise<DialogResult>) | undefined;
export declare function getDirectShare(request: ShareRequest): (() => Promise<import("./presentationTypes.js").ShareResult>) | undefined;
export declare function shareTextActions(value: string): any;
export declare function shareOptions(request: ShareRequest): ShareOption[];
//# sourceMappingURL=presentationHost.native.d.ts.map