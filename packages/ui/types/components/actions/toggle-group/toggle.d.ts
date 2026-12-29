import type { GetProps, StylePiece, ThestralUIElement } from '../../../styling/types/types.js';
export declare const ToggleFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    defaultActiveStyle?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type ToggleFrameProps = GetProps<typeof ToggleFrame>;
export type ToggleActiveProps = {
    activeStyle?: StylePiece | null;
    activeTheme?: string | null;
};
type ToggleItemExtraProps = ToggleActiveProps & {
    orientation?: 'horizontal' | 'vertical';
    defaultValue?: string;
    disabled?: boolean;
    active?: boolean;
    defaultActive?: boolean;
    onActiveChange?(active: boolean): void;
};
export type ToggleProps = ToggleFrameProps & ToggleItemExtraProps;
export declare const Toggle: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ToggleProps>;
export {};
//# sourceMappingURL=toggle.d.ts.map