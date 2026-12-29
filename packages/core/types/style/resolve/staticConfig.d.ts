type Style = Record<string, unknown>;
export declare function partitionStaticStyles<Variants extends Style, Piece>(authored: {
    variants?: Variants;
    baseStyle?: Style;
    passthroughClassName?: string;
}, staticConfig: {
    defaultProps?: Style;
    contextProps?: readonly string[];
    context?: {
        propKeys?: readonly string[];
    };
    inlineProps?: ReadonlySet<string>;
    disableBaseStylePiece?: boolean;
    variantStyleResolver?: unknown;
}, conf: {
    shorthands: Readonly<Record<string, string | undefined>>;
}, validStyles: Readonly<Record<string, boolean>>, makePiece: (style: Style, layer: 'base') => Piece): {
    baseStyle: Style | undefined;
    baseVariantProps: Style | undefined;
    baseStylePiece: Piece | undefined;
    baseStylePieces: Record<string, Piece> | undefined;
    defaultProps: Style | undefined;
    styledContextKeys: Set<string> | null;
    variants: Variants | undefined;
    variantStyleResolver: unknown;
    passthroughClassName: string | undefined;
};
export {};
//# sourceMappingURL=staticConfig.d.ts.map