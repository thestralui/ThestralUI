import { type SurfaceCardProps } from '../card/surface.js';
import { type GetProps } from '../../../styling/types/types.js';
export declare const SurfaceFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    elevated?: boolean | undefined;
    filled?: boolean | undefined;
    interactive?: boolean | undefined;
    outlined?: boolean | undefined;
    roundedFacet?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SurfaceProps = Omit<GetProps<typeof SurfaceFrame>, 'roundedFacet' | 'rounded'> & {
    /** shift the subtree to a relative theme level. */
    level?: 1 | 2 | 3 | 4;
    /** add the default component radius without depending on config shorthands. */
    rounded?: boolean;
    /** Use platform styling for a filled mobile panel. Rounded panels use the card shape. */
    native?: SurfaceCardProps['native'];
};
export declare const Surface: import("react").ForwardRefExoticComponent<Omit<import("../../../styling/types/types.js").GetFinalProps<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    elevated?: boolean | undefined;
    filled?: boolean | undefined;
    interactive?: boolean | undefined;
    outlined?: boolean | undefined;
    roundedFacet?: boolean | undefined;
}>, "rounded" | "roundedFacet"> & {
    /** shift the subtree to a relative theme level. */
    level?: 1 | 2 | 3 | 4;
    /** add the default component radius without depending on config shorthands. */
    rounded?: boolean;
    /** Use platform styling for a filled mobile panel. Rounded panels use the card shape. */
    native?: SurfaceCardProps['native'];
} & import("react").RefAttributes<import("../../../styling/types/types.js").ThestralUIElement>>;
//# sourceMappingURL=surface.skin.d.ts.map