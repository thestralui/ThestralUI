import type { CreateNativeToastsFn } from './types.js';
export declare const createNativeToast: CreateNativeToastsFn;
/**
 * Request notification permission from the browser.
 * Must be called from a user gesture (click/tap handler).
 */
export declare function requestNotificationPermission(): Promise<NotificationPermission | null>;
//# sourceMappingURL=createNativeToast.d.ts.map