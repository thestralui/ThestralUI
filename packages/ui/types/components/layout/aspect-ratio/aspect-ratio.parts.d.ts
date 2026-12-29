import { type GetProps } from '../../../styling/types/types.js';
type RatioProp = {
    /** Width divided by height. Defaults to 1 for a square. */
    ratio?: number;
};
export declare const AspectRatio: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "ratio"> & RatioProp, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    size?: number | import("../../../styling/types/types.js").Size | undefined;
}, "ratio">, import("../../../styling/types/types.js").StaticConfigPublic>;
export type AspectRatioProps = GetProps<typeof AspectRatio>;
export {};
//# sourceMappingURL=aspect-ratio.parts.d.ts.map