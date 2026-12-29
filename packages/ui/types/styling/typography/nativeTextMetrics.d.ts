import { type TextContext, type NativeTextMetrics } from '@thestralui/core/style/to-native/textMetrics';
export type { NativeTextMetrics } from '@thestralui/core/style/to-native/textMetrics';
export type AnimatedTextChannel = {
    fontSize: unknown;
    driver: string;
};
export type NativeTextContext = TextContext<AnimatedTextChannel>;
export declare function resolveTextMetrics(style: Record<string, unknown>, lineHeight: unknown, parent?: NativeTextContext, isStatic?: boolean, apply?: boolean): NativeTextMetrics;
//# sourceMappingURL=nativeTextMetrics.d.ts.map