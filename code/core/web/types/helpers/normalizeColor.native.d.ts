type DynamicColor = {
    dynamic: Record<string, string>;
};
export declare const normalizeColor: (color?: string | DynamicColor | null, opacity?: number) => string | DynamicColor | undefined;
export declare const getRgba: (color: string) => {
    r: number;
    g: number;
    b: number;
    a: number;
} | undefined;
export {};
//# sourceMappingURL=normalizeColor.native.d.ts.map