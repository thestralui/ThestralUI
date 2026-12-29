import type { AlertRequest, PresentationActions } from './presentationTypes.js';
export declare function getSystemPresentation(control?: 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet'): PresentationActions | undefined;
export declare function getWindowAlert(request: AlertRequest, dark: boolean, kind?: 'alert' | 'actionSheet'): (() => Promise<import("./presentationTypes.js").DialogResult>) | undefined;
export declare const getDirectShare: (source: import("./presentationTypes.js").ShareRequest, dark?: boolean, isMounted?: () => boolean) => (() => Promise<import("./presentationTypes.js").ShareResult>) | undefined, shareOptions: (request: import("./presentationTypes.js").ShareRequest) => import("./presentationTypes.js").ShareOption[];
export declare function shareTextActions(value: string): any;
//# sourceMappingURL=presentationHost.native.d.ts.map