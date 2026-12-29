import type { GetProps } from '../../../styling/types/types.js';
import type { Scope } from '../../../hooks/create-context/index.js';
import React from 'react';
type ScopedProps<P> = P & {
    __scopeGroup?: Scope;
};
declare const createGroupScope: import("../../../hooks/create-context/index.js").CreateScope;
export declare const GroupFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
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
export declare const Group: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export declare const YGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export declare const XGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof GroupExtraProps> & GroupExtraProps & {
    __scopeGroup?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeGroup" | keyof GroupExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Item: typeof GroupItem;
}>;
export { createGroupScope };
//# sourceMappingURL=group.parts.d.ts.map