export type NativeTextMetrics = {
    fontSize?: number;
    inheritsFontSize?: boolean;
    lineHeight?: number | `${number}px` | 'normal';
};
export type TextContext<Channel = unknown> = {
    parentFontSize?: number;
    parentLineHeight?: NativeTextMetrics['lineHeight'];
    animatedText?: Channel | null;
};
export declare function computeTextMetrics(style: Record<string, unknown>, lineHeight: unknown, parent?: TextContext, isStatic?: boolean, apply?: boolean): NativeTextMetrics;
//# sourceMappingURL=textMetrics.d.ts.map