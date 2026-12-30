import type { CreateNativeToastsFn } from '@thestralui/contracts/system-ui/toasts';
export declare const createNativeToast: CreateNativeToastsFn;
/**
 * Request notification permission from the browser.
 * Must be called from a user gesture (click/tap handler).
 */
export declare function requestNotificationPermission(): Promise<NotificationPermission | null>;
//# sourceMappingURL=notifications.d.ts.map