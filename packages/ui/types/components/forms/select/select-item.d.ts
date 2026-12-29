import type { GetProps, ThestralUIElement } from '../../../styling/types/types.js';
import * as React from 'react';
type SelectItemContextValue = {
    value: string;
    textId: string;
    textValue?: string;
    isSelected: boolean;
};
export declare const SelectItemContextProvider: React.Provider<SelectItemContextValue> & React.ProviderExoticComponent<Partial<SelectItemContextValue> & {
    children?: React.ReactNode;
    scope?: string;
}>, useSelectItemContext: (scope?: string) => SelectItemContextValue;
export interface SelectItemExtraProps {
    value: string;
    disabled?: boolean;
    textValue?: string;
}
export interface SelectItemProps extends Omit<GetProps<typeof SelectItemFrame>, keyof SelectItemExtraProps>, SelectItemExtraProps {
}
export declare const SelectItemFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectItem: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope" | keyof SelectItemExtraProps> & SelectItemExtraProps & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof SelectItemExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
export {};
//# sourceMappingURL=select-item.d.ts.map