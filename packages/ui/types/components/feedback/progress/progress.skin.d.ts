import { type GetProps } from '../../../styling/types/types.js';
import { type ProgressExtraProps } from './index.js';
export declare const ProgressIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
    __scopeProgress?: import("../../../hooks/create-context/index.js").Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeProgress">, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const ProgressFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress" | keyof ProgressExtraProps> & ProgressExtraProps & {
    __scopeProgress?: import("../../../hooks/create-context/index.js").Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    size?: import("./progress.parts.js").ProgressSize | undefined;
}, "__scopeProgress" | keyof ProgressExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Progress: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress" | keyof ProgressExtraProps> & ProgressExtraProps & {
    __scopeProgress?: import("../../../hooks/create-context/index.js").Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    size?: import("./progress.parts.js").ProgressSize | undefined;
}, "__scopeProgress" | keyof ProgressExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeProgress"> & {
        __scopeProgress?: import("../../../hooks/create-context/index.js").Scope;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeProgress">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type ProgressProps = GetProps<typeof ProgressFrame> & ProgressExtraProps;
export {};
//# sourceMappingURL=progress.skin.d.ts.map