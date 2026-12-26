import type { GetProps, StylePiece, ThestralUIElement } from '@thestralui/web';
export declare const ToggleFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {
    active?: boolean | undefined;
    defaultActiveStyle?: boolean | undefined;
}, import("@thestralui/web").StaticConfigPublic>;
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
export declare const Toggle: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ToggleProps>;
export {};
//# sourceMappingURL=Toggle.d.ts.map