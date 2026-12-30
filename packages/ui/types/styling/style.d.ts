import type { StaticShapeStyle, StylePiece } from './types/types.js';
export declare function commitStyleClasses(piece: StylePiece, classes: Record<string, string>): void;
export declare function isStylePiece(value: unknown): value is StylePiece;
export declare function isStylePieceCacheable(piece: StylePiece): boolean;
export type MakeStylePiece = (definition: StaticShapeStyle, layer?: 'base' | 'style') => StylePiece;
export declare function createStylePiece(definition: StaticShapeStyle): StylePiece;
/**
 * Creates a statically-shaped style fragment. The fragment is accepted only by
 * ThestralUI's `style` prop; array order uses the style prop's normal last-wins
 * precedence.
 */
export declare function style(definition: StaticShapeStyle): StylePiece;
//# sourceMappingURL=style.d.ts.map