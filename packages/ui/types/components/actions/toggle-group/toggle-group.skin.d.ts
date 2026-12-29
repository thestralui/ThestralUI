import { type ComponentSize, type GetProps, type ThestralUIElement } from '../../../styling/types/types.js';
export type ToggleGroupSize = ComponentSize | boolean;
export declare const ToggleGroupItem: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof import("./toggle.js").ToggleActiveProps> & import("./toggle.js").ToggleActiveProps & {
    value: string;
    id?: string;
    disabled?: boolean;
} & {
    __scopeToggleGroup?: string;
}, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    defaultActiveStyle?: boolean | undefined;
    size?: ToggleGroupSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ToggleGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, (import("./toggle-group.parts.js").ToggleGroupProps & {
    __scopeToggleGroup?: string;
}) & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>>, {
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof import("./toggle.js").ToggleActiveProps> & import("./toggle.js").ToggleActiveProps & {
        value: string;
        id?: string;
        disabled?: boolean;
    } & {
        __scopeToggleGroup?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        active?: boolean | undefined;
        defaultActiveStyle?: boolean | undefined;
        size?: ToggleGroupSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type ToggleGroupItemProps = GetProps<typeof ToggleGroupItem>;
//# sourceMappingURL=toggle-group.skin.d.ts.map