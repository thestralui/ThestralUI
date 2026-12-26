import type { GetProps, ThestralUIElement } from '@thestralui/core';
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
export declare const SelectItemFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItem: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof SelectItemExtraProps> & SelectItemExtraProps & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope" | keyof SelectItemExtraProps>, import("@thestralui/core").StaticConfigPublic>;
export {};
//# sourceMappingURL=SelectItem.d.ts.map