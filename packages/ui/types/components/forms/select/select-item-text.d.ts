import type { GetProps, ThestralUITextElement } from '../../../styling/types/types.js';
import type { SelectScopedProps } from './select.types.js';
export declare const ITEM_TEXT_NAME = "SelectItemText";
export declare const SelectItemTextFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, import("../../../styling/types/types.js").TextStylePropsBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
type SelectItemTextExtraProps = SelectScopedProps<{}>;
export type SelectItemTextProps = GetProps<typeof SelectItemTextFrame> & SelectItemTextExtraProps;
export declare const SelectItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export {};
//# sourceMappingURL=select-item-text.d.ts.map