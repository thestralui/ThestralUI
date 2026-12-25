import type { ToastT } from './ToastState.js';
import type { BurntToastOptions } from './types.js';
/**
 * Web notifications require browser permission.
 * Returns true if the toast was handled natively, false if it should fall through to in-app.
 */
declare function dispatchNativeToast(toast: ToastT, opts: {
    duration: number;
    closeLabel?: string;
    usesDefaultDuration?: boolean;
    burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>;
    notificationOptions?: NotificationOptions;
}): boolean;
export interface NativeToastQueue {
    dispatch: typeof dispatchNativeToast;
    dismiss(id: ToastT['id'], notify?: boolean): void;
    dispose(): void;
}
export declare function createNativeToastQueue(): NativeToastQueue;
export {};
//# sourceMappingURL=dispatchNativeToast.d.ts.map