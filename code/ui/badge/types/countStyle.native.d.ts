declare const sizes: {
    small: number;
    medium: number;
    large: number;
};
export declare function useCountStyle(size: keyof typeof sizes): {
    readonly frame: {
        readonly backgroundColor: "#b3261e" | "#f2b8b5" | "#ff383c" | "#ff4245";
        readonly minWidth: number;
        readonly minHeight: number;
        readonly paddingHorizontal: 4;
        readonly paddingVertical: 0;
        readonly borderRadius: 999;
    };
    readonly label: {
        readonly fontSize: number;
        readonly fontWeight: '500';
        readonly lineHeight: `${number}px`;
        readonly includeFontPadding: false;
        readonly color: "#601410" | "#ffffff";
    };
};
export {};
//# sourceMappingURL=countStyle.native.d.ts.map