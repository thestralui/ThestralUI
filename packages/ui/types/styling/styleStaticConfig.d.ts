import type { StaticConfig, StylePiece } from './types/types.js';
export { getStyleStaticConfig } from './getSplitStyles.js';
export type StyleStaticConfig = {
    baseStyle: Record<string, any> | undefined;
    baseVariantProps: Record<string, any> | undefined;
    baseStylePiece: StylePiece | undefined;
    baseStylePieces: Record<string, StylePiece> | undefined;
    defaultProps: Record<string, any> | undefined;
    styledContextKeys: Set<string> | null;
    variants: StaticConfig['variants'];
    variantStyleResolver: any;
    passthroughClassName: string | undefined;
};
//# sourceMappingURL=styleStaticConfig.d.ts.map