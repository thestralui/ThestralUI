import type { ComponentSize, GetProps, SizeTokens } from '@thestralui/core';
import { type ColorTokens } from '@thestralui/core';
import type { Scope } from '@thestralui/create-context';
declare const createProgressScope: import("@thestralui/create-context").CreateScope;
export declare const ProgressIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type ProgressIndicatorProps = GetProps<typeof ProgressIndicatorFrame>;
declare const ProgressIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
    __scopeProgress?: Scope;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeProgress">, import("@thestralui/core").StaticConfigPublic>;
export type ProgressSize = ComponentSize | SizeTokens | number | boolean;
export declare const ProgressFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    size?: ProgressSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export interface ProgressExtraProps {
    native?: import('@thestralui/core').NativeValue<'mobile' | 'ios' | 'android'>;
    tintColor?: ColorTokens | string;
    trackColor?: ColorTokens | string;
    value?: number | null | undefined;
    max?: number;
    getValueLabel?(value: number, max: number): string;
}
export type ProgressProps = GetProps<typeof ProgressFrame> & ProgressExtraProps;
declare const Progress: import("@thestralui/helpers").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeProgress" | keyof ProgressExtraProps> & ProgressExtraProps & {
    __scopeProgress?: Scope;
}, import("@thestralui/core").StackStyleBase, Omit<{
    size?: ProgressSize | undefined;
}, "__scopeProgress" | keyof ProgressExtraProps>, import("@thestralui/core").StaticConfigPublic>, {
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
        __scopeProgress?: Scope;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeProgress">, import("@thestralui/core").StaticConfigPublic>;
}>;
export { createProgressScope, Progress, ProgressIndicator };
//# sourceMappingURL=Progress.d.ts.map