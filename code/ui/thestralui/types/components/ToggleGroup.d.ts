import { type ComponentSize, type GetProps, type ThestralUIElement } from '@thestralui/core';
export type ToggleGroupSize = ComponentSize | boolean;
export declare const ToggleGroupItem: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "__scopeToggleGroup" | keyof {
    activeStyle?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeStyle'];
    activeTheme?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeTheme'];
    value: string;
    id?: string;
    disabled?: boolean;
}> & {
    activeStyle?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeStyle'];
    activeTheme?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeTheme'];
    value: string;
    id?: string;
    disabled?: boolean;
} & {
    __scopeToggleGroup?: string;
}, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    defaultActiveStyle?: boolean | undefined;
    size?: ToggleGroupSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ToggleGroup: import("@thestralui/core").Combined<import("@thestralui/core").RefComponent<ThestralUIElement, (import("@thestralui/toggle-group").ToggleGroupProps & {
    __scopeToggleGroup?: string;
}) & import("@thestralui/core").RefProp<ThestralUIElement>>, {
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "__scopeToggleGroup" | keyof {
        activeStyle?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeStyle'];
        activeTheme?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeTheme'];
        value: string;
        id?: string;
        disabled?: boolean;
    }> & {
        activeStyle?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeStyle'];
        activeTheme?: import("@thestralui/toggle-group/types/Toggle").ToggleProps['activeTheme'];
        value: string;
        id?: string;
        disabled?: boolean;
    } & {
        __scopeToggleGroup?: string;
    }, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        defaultActiveStyle?: boolean | undefined;
        size?: ToggleGroupSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
}>;
export type ToggleGroupItemProps = GetProps<typeof ToggleGroupItem>;
//# sourceMappingURL=ToggleGroup.d.ts.map