declare const sizes: {
    small: number;
    medium: number;
    large: number;
};
export declare function useCountStyle(size: keyof typeof sizes, allowAccessory: boolean): {
    readonly frame: {
        readonly alignSelf: 'center';
        readonly backgroundColor: 'transparent';
        readonly paddingHorizontal: 0;
        readonly paddingVertical: 0;
        readonly minWidth?: undefined;
        readonly minHeight?: undefined;
        readonly borderRadius?: undefined;
    };
    readonly label: {
        readonly fontFamily: "System";
        readonly fontSize: number;
        readonly fontWeight: '400';
        readonly lineHeight: `${number}px`;
        readonly color: "rgba(0,0,0,0.5)" | "rgba(255,255,255,0.5)";
    };
} | {
    readonly frame: {
        readonly alignSelf?: undefined;
        readonly backgroundColor: "#b3261e" | "#f2b8b5" | "#ff383c" | "#ff4245";
        readonly minWidth: number;
        readonly minHeight: number;
        readonly paddingHorizontal: 4;
        readonly paddingVertical: 0;
        readonly borderRadius: 999;
    };
    readonly label: {
        readonly fontFamily?: undefined;
        readonly fontSize: number;
        readonly fontWeight: '500';
        readonly letterSpacing?: number | undefined;
        readonly lineHeight: `${number}px`;
        readonly includeFontPadding: false;
        readonly color: "#601410" | "#ffffff";
    };
};
export {};
//# sourceMappingURL=count-style.native.d.ts.map