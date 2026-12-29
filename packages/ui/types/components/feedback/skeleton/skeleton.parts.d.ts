import { View } from '../../../styling/types/native-view.js';
import { type GetProps, type SizeTokens } from '../../../styling/types/types.js';
declare const sizeTokens: {
    readonly xs: '2';
    readonly sm: '3';
    readonly md: '4';
    readonly lg: '6';
    readonly xl: '8';
};
type ViewProps = GetProps<typeof View>;
type SkeletonOptions = {
    children?: never;
    /** The outline of the content being loaded. */
    shape?: 'text' | 'circle' | 'rect';
    /** Number of placeholder rows for the text shape. */
    lines?: number;
    /** Row or rectangle height, or the diameter of a circle. */
    size?: keyof typeof sizeTokens | SizeTokens | number;
    /** Reading direction for the text rows and shimmer. */
    dir?: 'ltr' | 'rtl';
};
export type SkeletonProps = ViewProps & SkeletonOptions;
export declare const Skeleton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "accessibilityLabel" | "accessibilityState" | "aria-label" | keyof SkeletonOptions> & SkeletonOptions & Pick<import("../../../styling/types/types.js").GetFinalProps<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}>, "accessibilityLabel" | "accessibilityState" | "aria-label">, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "accessibilityLabel" | "accessibilityState" | "aria-label" | keyof SkeletonOptions>, import("../../../styling/types/types.js").StaticConfigPublic>;
export {};
//# sourceMappingURL=skeleton.parts.d.ts.map