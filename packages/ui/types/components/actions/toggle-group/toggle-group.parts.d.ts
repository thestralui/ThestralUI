import { RovingFocusGroup } from '../../../behaviors/focus/RovingFocusGroup.js';
import type { GetProps, ThestralUIElement } from '../../../styling/types/types.js';
import type { NativeValue } from '@thestralui/core/controls/platform';
import type { RNViewProps } from '../../../styling/types/RNExclusiveTypes.js';
import React from 'react';
import type { ToggleActiveProps } from './toggle.js';
import { ToggleFrame } from './toggle.js';
type ToggleGroupItemExtraProps = ToggleActiveProps & {
    value: string;
    id?: string;
    disabled?: boolean;
};
type ToggleGroupItemProps = GetProps<typeof ToggleFrame> & ToggleGroupItemExtraProps;
type ScopedProps<P> = P & {
    __scopeToggleGroup?: string;
};
interface ToggleGroupSingleProps extends ToggleGroupImplSingleProps {
    type: 'single';
}
interface ToggleGroupMultipleProps extends ToggleGroupImplMultipleProps {
    type: 'multiple';
}
interface ToggleGroupGeneralProps extends ToggleGroupImplProps {
    type: 'single' | 'multiple';
    value?: string | string[];
    defaultValue?: string | string[];
    onValueChange?(value: any): void;
    disableDeactivation?: boolean;
}
type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps | ToggleGroupGeneralProps;
declare const ToggleGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<ToggleGroupProps>>, {
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof ToggleActiveProps> & ToggleActiveProps & {
        value: string;
        id?: string;
        disabled?: boolean;
    } & {
        __scopeToggleGroup?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        active?: boolean | undefined;
        defaultActiveStyle?: boolean | undefined;
    }, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof ToggleActiveProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
interface ToggleGroupImplSingleProps extends ToggleGroupImplProps {
    /** The controlled stateful value of the item that is pressed. */
    value?: string;
    /** The value of the item that is pressed when initially rendered. */
    defaultValue?: string;
    /** The callback that fires when the value of the toggle group changes. */
    onValueChange?(value: string): void;
    /** Won't let the user turn the active item off. */
    disableDeactivation?: boolean;
}
interface ToggleGroupImplMultipleProps extends ToggleGroupImplProps {
    /** The controlled stateful value of the items that are pressed. */
    value?: string[];
    /** The value of the items that are pressed when initially rendered. */
    defaultValue?: string[];
    /** The callback that fires when the state of the toggle group changes. */
    onValueChange?(value: string[]): void;
    disableDeactivation?: boolean;
}
type RovingFocusGroupProps = React.ComponentPropsWithoutRef<typeof RovingFocusGroup>;
declare const ToggleGroupFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    orientation?: "horizontal" | "vertical" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type ToggleGroupImplExtraProps = {
    native?: NativeValue;
    onLayout?: RNViewProps['onLayout'];
    orientation?: 'horizontal' | 'vertical';
    rovingFocus?: boolean;
    dir?: RovingFocusGroupProps['dir'];
    loop?: RovingFocusGroupProps['loop'];
    color?: string;
};
type ToggleGroupImplProps = Omit<GetProps<typeof ToggleGroupFrame>, 'orientation'> & ToggleGroupImplExtraProps;
export { ToggleGroup };
export type { ToggleGroupItemProps, ToggleGroupMultipleProps, ToggleGroupProps, ToggleGroupSingleProps, };
//# sourceMappingURL=toggle-group.parts.d.ts.map