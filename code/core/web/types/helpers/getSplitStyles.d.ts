import type { TextStyle as NativeTextStyle } from '@thestralui/react-native-types';
import type { AllGroupContexts, AnimationDriverLike, ComponentContextI, DebugProp, GetStyleResult, GetStyleState, SplitStyleProps, StaticConfig, StylePiece, ThestralUIComponentState, ThestralUIInternalConfig, TextStyle, ThemeParsed } from '../types.js';
import { getStyleStaticConfig, type StyleStaticConfig } from './styleStaticConfig.js';
export { getStyleStaticConfig };
import { styleOriginalValues } from './styleOriginalValues.js';
export { STYLE_TOKEN_PROVENANCE_KEY, getStyleTokenProvenance } from './styleProvenance.js';
export type { StyleDebugReceipt, StyleDebugTier, StyleTokenBinding, StyleTokenProvenance, } from './styleProvenance.js';
export { styleOriginalValues };
export type SplitStyles = ReturnType<typeof getSplitStyles>;
export type SplitStyleResult = ReturnType<typeof getSplitStyles>;
export type StyleSplitter = (props: {
    [key: string]: any;
}, staticConfig: StaticConfig, theme: ThemeParsed, themeName: string, componentState: ThestralUIComponentState, styleProps: SplitStyleProps, parentSplitStyles?: GetStyleResult | null, context?: ComponentContextI, groupContext?: AllGroupContexts | null, elementType?: string, startedUnhydrated?: boolean, debug?: DebugProp, animationDriver?: AnimationDriverLike | null, styleStaticConfig?: StyleStaticConfig) => null | GetStyleResult;
export declare function isValidStyleKey(key: string, validStyles: Record<string, boolean>): boolean;
export declare const getSplitStyles: StyleSplitter;
export declare function resolveStylePieceForTheme(piece: StylePiece, theme: ThemeParsed, themeName: string): TextStyle & NativeTextStyle;
export type MergeStyle = (state: GetStyleState, key: string, value: any, disableNormalize?: boolean, originalValue?: any) => void;
export declare const windowDependentStyles: WeakSet<GetStyleResult>;
type ConditionalValueSink = (payload: any, condition: unknown, source: any) => void;
export declare function walkConditionalValue(state: GetStyleState, property: string, value: any, parent: unknown, sink: ConditionalValueSink | null, warnMode?: number, contextOnly?: boolean): boolean;
export declare function emitVariantStyle(state: GetStyleState, key: string, value: any, original: any, condition: unknown, disabled: boolean): void;
export declare function getFontFamilyFromNameOrVariable(input: any, conf: ThestralUIInternalConfig): string | undefined;
export * from './tokenCategories.js';
//# sourceMappingURL=getSplitStyles.d.ts.map