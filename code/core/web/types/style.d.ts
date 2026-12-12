import type { StaticShapeStyle, StylePiece, ThemeParsed, TextStyle } from './types.js';
type StylePieceLayer = 'base' | 'style';
type StylePieceCompiler = (piece: StylePiece, layer: StylePieceLayer) => void;
type StylePieceResolver = (piece: StylePiece, theme: ThemeParsed, themeName: string) => TextStyle;
export declare let resolveRenderedStylePiece: StylePieceResolver | undefined;
export declare function setStylePieceCompiler(compiler: StylePieceCompiler, resolver: StylePieceResolver): void;
export declare function setStandaloneStyleCompiler(compiler: StylePieceCompiler): void;
export declare function isStylePiece(value: unknown): value is StylePiece;
export declare function isStylePieceCacheable(piece: StylePiece): boolean;
export declare function createStylePiece(definition: StaticShapeStyle, layer?: StylePieceLayer): StylePiece;
/**
 * Creates a statically-shaped style fragment. The fragment is accepted only by
 * ThestralUI's `style` prop; array order uses the style prop's normal last-wins
 * precedence.
 */
export declare function style(definition: StaticShapeStyle): StylePiece;
export {};
//# sourceMappingURL=style.d.ts.map