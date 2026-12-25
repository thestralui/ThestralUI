import { type SurfaceCardProps } from '@thestralui/card/surface';
import { type GetProps } from '@thestralui/core';
export declare const SurfaceFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    elevated?: boolean | undefined;
    filled?: boolean | undefined;
    interactive?: boolean | undefined;
    outlined?: boolean | undefined;
    roundedFacet?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export type SurfaceProps = Omit<GetProps<typeof SurfaceFrame>, 'roundedFacet' | 'rounded'> & {
    /** shift the subtree to a relative theme level. */
    level?: 1 | 2 | 3 | 4;
    /** add the default component radius without depending on config shorthands. */
    rounded?: boolean;
    /** Use platform styling for a filled mobile panel. Rounded panels use the card shape. */
    native?: SurfaceCardProps['native'];
};
export declare const Surface: import("react").ForwardRefExoticComponent<Omit<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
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
} & import("react").RefAttributes<import("@thestralui/core").ThestralUIElement>>;
//# sourceMappingURL=Surface.d.ts.map