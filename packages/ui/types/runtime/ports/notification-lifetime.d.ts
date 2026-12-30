export declare let observeNotification: (handle: unknown, onClose: () => void) => (closed: boolean) => void;
export declare function bindNotificationLifetime(host: {
    observeNotification: typeof observeNotification;
}): void;
//# sourceMappingURL=notification-lifetime.d.ts.map