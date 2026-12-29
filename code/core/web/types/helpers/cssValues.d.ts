export declare function webStyleValue(value: any, property: string, stylePropsUnitless: object): any;
export declare function webShadow(offset: {
    width?: number;
    height?: number;
} | undefined, radius: any, color: string): string;
export declare function webFlex(value: number, compat: string | undefined): string | number;
export declare function webTransform(property: string, value: unknown, emit: (property: string, value: unknown) => void, compose: (name: 'translate' | 'scale') => void): void;
//# sourceMappingURL=cssValues.d.ts.map