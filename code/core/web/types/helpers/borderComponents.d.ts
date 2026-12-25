export declare const lineStyles: Set<string>;
export declare function splitComponents(value: string): string[];
export declare function startsValueFunction(value: string): boolean;
export type BorderComponents = {
    width?: string;
    style?: string;
    color?: string;
};
export declare function classifyBorderComponents(raw: string, allowAuto?: boolean): BorderComponents;
/** Native only supports three line styles. CSS hides omitted and hidden strokes. */
export declare function nativeBorderComponents(parts: BorderComponents): BorderComponents;
//# sourceMappingURL=borderComponents.d.ts.map