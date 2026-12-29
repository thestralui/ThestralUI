import type { NativeToastRef } from '@thestralui/contracts/system-ui/toasts';
export type { NativeToastRef } from '@thestralui/contracts/system-ui/toasts';
export type { SwipeDirection } from '../../../behaviors/gestures/swipe-direction.js';
type BurntLayout = {
    iconSize?: {
        width: number;
        height: number;
    };
};
export type BurntToastOptions = {
    title: string;
    message?: string;
    /**
     * Defaults to `done`.
     */
    preset?: 'done' | 'error' | 'none';
    /**
     * Duration in seconds.
     */
    duration?: number;
    haptic?: 'success' | 'warning' | 'error' | 'none';
    /**
     * Defaults to `true`.
     */
    shouldDismissByDrag?: boolean;
    /**
     * Change the presentation side.
     * @platform ios
     */
    from?: 'top' | 'bottom';
    layout?: BurntLayout;
};
export interface CreateNativeToastOptions {
    /**
     * Body of the toast
     */
    message?: BurntToastOptions['message'];
    /**
     * Duration of toast in ms
     *
     * @example 1000
     */
    duration?: BurntToastOptions['duration'];
    /**
     * Options for the Burnt adapter on iOS. Android uses system Toast or Material Snackbar.
     */
    burntOptions?: Omit<BurntToastOptions, 'title' | 'message' | 'duration'>;
    /**
     * Options for the notification API if you're using native toasts on web
     */
    notificationOptions?: NotificationOptions;
}
export type CreateNativeToastsFn = (title: string, options: CreateNativeToastOptions) => {
    nativeToastRef?: NativeToastRef;
} | boolean | Promise<void>;
//# sourceMappingURL=toast.types.d.ts.map