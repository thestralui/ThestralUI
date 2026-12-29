import type { AlertSize, AlertVariant } from './alert.parts.js';
export declare function useAlertStyle(size: AlertSize, variant: AlertVariant): {
    readonly frame: {
        readonly alignItems: 'center';
        readonly borderWidth: 0;
        readonly borderRadius: 14 | 16;
        readonly backgroundColor: string;
        readonly padding: number;
        readonly gap: 12;
    };
    readonly title: {
        readonly color: "#1c1c1e" | "#f2f2f7";
        readonly fontWeight: "500" | "600";
        readonly fontSize: number;
        readonly lineHeight: `${number}px`;
    };
    readonly description: {
        readonly color: "#3a3a3c" | "#d1d1d6";
        readonly fontSize: number;
        readonly lineHeight: `${number}px`;
    };
    readonly content: {
        readonly gap: 8;
        readonly alignItems: 'flex-start';
    };
    readonly message: {
        readonly gap: 3;
        readonly alignSelf: 'stretch';
    };
    readonly dismiss: {
        readonly minWidth: 44 | 48;
        readonly minHeight: 44 | 48;
    };
    readonly closeColor: "#3a3a3c" | "#d1d1d6";
    readonly closeSize: 20 | 24;
};
//# sourceMappingURL=alert-style.native.d.ts.map