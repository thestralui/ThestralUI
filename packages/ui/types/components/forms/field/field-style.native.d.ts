export declare const fieldText: {
    readonly color: 'color';
};
export declare const fieldLabel: {
    readonly minHeight?: number | undefined;
    readonly minWidth?: number | undefined;
    readonly color: 'color';
    readonly accessibilityRole: 'text';
    readonly hitSlop?: {
        top: number;
        bottom: number;
    } | undefined;
    readonly textAlignVertical: 'center';
};
export declare const floatsLabel: boolean;
export declare const inlineLabelStyle: {
    readonly fontFamily?: undefined;
    readonly minHeight?: undefined;
    hitSlop?: undefined;
    fontSize?: undefined;
    readonly color?: undefined;
} | {
    minHeight: number;
    hitSlop: {
        top: number;
        bottom: number;
    };
    fontSize: 17;
    fontFamily: "System";
    readonly color: string | number | import("../../../styling/types/native/index.js").NativeColorValue;
};
//# sourceMappingURL=field-style.native.d.ts.map