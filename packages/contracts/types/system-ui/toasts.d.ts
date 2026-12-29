export interface NativeToastRef {
    close(): void;
}
export interface ToastOptions {
    message?: string;
    /** Milliseconds, including the time spent waiting for automatic dismissal. */
    duration?: number;
    preset?: 'done' | 'error' | 'none';
    haptic?: 'success' | 'warning' | 'error' | 'none';
    shouldDismissByDrag?: boolean;
    from?: 'top' | 'bottom';
    notificationOptions?: {
        body?: string;
        icon?: string;
        tag?: string;
        silent?: boolean | null;
        data?: unknown;
    };
}
export interface Toasts {
    createNativeToast(title: string, options: ToastOptions): {
        nativeToastRef?: NativeToastRef;
    } | boolean | Promise<void>;
    requestNotificationPermission(): Promise<'default' | 'granted' | 'denied' | null>;
}
export interface MaterialToasts {
    showToast(request: {
        id: string;
        title: string;
        description?: string;
        duration: number;
        loading?: boolean;
        action?: string;
        cancel?: string;
    }): Promise<string>;
    dismissToast(id: string): void;
}
export type CreateNativeToastsFn = Toasts['createNativeToast'];
//# sourceMappingURL=toasts.d.ts.map