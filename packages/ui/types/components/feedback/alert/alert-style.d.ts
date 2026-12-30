import type { AlertSize, AlertVariant } from './alert.parts.js';
export declare function useAlertStyle(size: AlertSize, _variant: AlertVariant): {
    readonly frame: {};
    readonly title: {
        readonly fontWeight: '700';
        readonly fontSize: "3" | "5" | "7";
    };
    readonly description: {
        readonly fontSize: "3" | "5" | "7";
    };
    readonly content: {
        readonly gap: '1';
    };
    readonly message: {};
    readonly dismiss: {};
    readonly closeColor: 'color';
    readonly closeSize: 16;
};
//# sourceMappingURL=alert-style.d.ts.map