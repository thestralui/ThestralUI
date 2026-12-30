import { type ToastT } from './toast-state.js';
import type { BurntToastOptions } from './toast.types.js';
export interface NativeToastQueue {
    dispatch(toast: ToastT, opts: {
        duration: number;
        closeLabel?: string;
        usesDefaultDuration?: boolean;
        burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>;
        notificationOptions?: NotificationOptions;
    }): boolean;
    dismiss(id: ToastT['id'], notify?: boolean): void;
    dispose(): void;
}
export declare function createNativeToastQueue(): NativeToastQueue;
//# sourceMappingURL=dispatch-native-toast.d.ts.map