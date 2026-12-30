import type { ComponentSize, GetProps, SizeTokens } from '../../../styling/types/types.js';
import { type ColorTokens } from '../../../styling/types/types.js';
import type { Scope } from '../../../hooks/create-context/index.js';
declare const createProgressScope: import("../../../hooks/create-context/index.js").CreateScope;
export declare const ProgressIndicatorFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type ProgressIndicatorProps = GetProps<typeof ProgressIndicatorFrame>;
declare const ProgressIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
    __scopeProgress?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeProgress">, import("../../../styling/types/types.js").StaticConfigPublic>;
export type ProgressSize = ComponentSize | SizeTokens | number | boolean;
export declare const ProgressFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    size?: ProgressSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export interface ProgressExtraProps {
    native?: import('@thestralui/core/controls/platform').NativeValue<'mobile' | 'ios' | 'android'>;
    tintColor?: ColorTokens | string;
    trackColor?: ColorTokens | string;
    value?: number | null | undefined;
    max?: number;
    getValueLabel?(value: number, max: number): string;
}
export type ProgressProps = GetProps<typeof ProgressFrame> & ProgressExtraProps;
declare const Progress: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress" | keyof ProgressExtraProps> & ProgressExtraProps & {
    __scopeProgress?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    size?: ProgressSize | undefined;
}, "__scopeProgress" | keyof ProgressExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
        __scopeProgress?: Scope;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeProgress">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export { createProgressScope, Progress, ProgressIndicator };
//# sourceMappingURL=progress.parts.d.ts.map