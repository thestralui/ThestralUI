import type { AlertRequest, DialogResult, PresentationActions, ShareOption, ShareRequest } from './presentationTypes.js';
export declare function getSystemPresentation(control?: 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet'): PresentationActions | undefined;
export declare function getWindowAlert(request: AlertRequest, dark: boolean, kind?: 'alert' | 'actionSheet'): (() => Promise<DialogResult>) | undefined;
export declare function getDirectShare(source: ShareRequest, dark?: boolean, isMounted?: () => boolean): (() => Promise<import("./presentationTypes.js").ShareResult>) | undefined;
export declare function shareTextActions(value: string): any;
export declare function shareOptions(request: ShareRequest): ShareOption[];
//# sourceMappingURL=presentationHost.native.d.ts.map