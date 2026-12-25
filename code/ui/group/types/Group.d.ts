import type { GetProps } from '@thestralui/core';
import type { Scope } from '@thestralui/create-context';
import React from 'react';
type ScopedProps<P> = P & {
    __scopeGroup?: Scope;
};
declare const createGroupScope: import("@thestralui/create-context").CreateScope;
export declare const GroupFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type GroupExtraProps = {
    orientation?: 'horizontal' | 'vertical';
    disabled?: boolean;
};
export type GroupProps = GetProps<typeof GroupFrame> & GroupExtraProps;
export type GroupItemProps = {
    children: React.ReactNode;
    /**
     * forces the item to be a starting, center or ending item and gets the respective styles
     */
    forcePlacement?: 'first' | 'center' | 'last';
};
declare function GroupItem(props: ScopedProps<GroupItemProps & Record<string, any>>): React.ReactNode;
export declare const useGroupItem: (childrenProps: {
    disabled?: boolean;
}, forcePlacement?: GroupItemProps['forcePlacement'], __scopeGroup?: Scope) => {
    disabled: boolean | undefined;
    borderTopLeftRadius?: number | undefined;
    borderTopRightRadius?: number | undefined;
    borderTopWidth?: number | undefined;
    borderBottomLeftRadius?: number | undefined;
    borderBottomRightRadius?: number | undefined;
} | {
    disabled: boolean | undefined;
    borderTopRightRadius?: number | undefined;
    borderBottomRightRadius?: number | undefined;
    borderRightWidth?: number | undefined;
    borderTopLeftRadius?: number | undefined;
    borderBottomLeftRadius?: number | undefined;
} | {
    disabled: boolean | undefined;
    borderTopLeftRadius?: number | undefined;
    borderBottomLeftRadius?: number | undefined;
    borderLeftWidth?: number | undefined;
    borderTopRightRadius?: number | undefined;
    borderBottomRightRadius?: number | undefined;
};
export declare const Group: import("@thestralui/helpers").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("@thestralui/core").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export declare const YGroup: import("@thestralui/helpers").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("@thestralui/core").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export declare const XGroup: import("@thestralui/helpers").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("@thestralui/core").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export { createGroupScope };
//# sourceMappingURL=Group.d.ts.map