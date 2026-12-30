import type { ToastOptions } from '@thestralui/contracts/system-ui/toasts';
type IndicatorOptions = Pick<ToastOptions, 'message' | 'duration'> & {
    burntOptions?: Omit<ToastOptions, 'message' | 'duration' | 'notificationOptions'>;
};
export declare function showIndicator(toast: (request: object) => unknown, title: string, { message, duration, burntOptions }: IndicatorOptions): boolean | Promise<void>;
type IndicatorHost = {
    addListener?(event: 'onToastDragDismiss', listener: (event: {
        presentationID: string;
    }) => void): {
        remove(): void;
    };
    toastAsync?: unknown;
    dismissToastAsync?(id: string): unknown;
};
export declare function bindIndicator(host: IndicatorHost | undefined, presentationID: string, onDismiss: () => void, closeCustom: () => void): {
    drag: {
        remove(): void;
    } | undefined;
    close(): void;
};
export {};
//# sourceMappingURL=indicator.d.ts.map