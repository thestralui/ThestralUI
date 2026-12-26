import { RovingFocusGroup } from '@thestralui/roving-focus';
import type { GetProps, NativeValue, RNViewProps, ThestralUIElement } from '@thestralui/web';
import React from 'react';
import type { ToggleActiveProps } from './Toggle.js';
import { ToggleFrame } from './Toggle.js';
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
declare const ToggleGroup: import("@thestralui/helpers").Combined<import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ScopedProps<ToggleGroupProps>>, {
    Item: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof ToggleActiveProps> & ToggleActiveProps & {
        value: string;
        id?: string;
        disabled?: boolean;
    } & {
        __scopeToggleGroup?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{
        active?: boolean | undefined;
        defaultActiveStyle?: boolean | undefined;
    }, "__scopeToggleGroup" | "disabled" | "id" | "value" | keyof ToggleActiveProps>, import("@thestralui/web").StaticConfigPublic>;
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
declare const ToggleGroupFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {
    orientation?: "horizontal" | "vertical" | undefined;
}, import("@thestralui/web").StaticConfigPublic>;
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
//# sourceMappingURL=ToggleGroup.d.ts.map