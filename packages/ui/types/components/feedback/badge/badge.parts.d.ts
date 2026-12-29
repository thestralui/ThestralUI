import { type GetProps } from '../../../styling/types/types.js';
import type { ReactElement, ReactNode } from 'react';
declare const BadgeFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const sizes: {
    readonly small: {
        readonly font: 'xs';
        readonly padding: '1.5';
        readonly diameter: '1.5';
    };
    readonly medium: {
        readonly font: 'sm';
        readonly padding: '2';
        readonly diameter: '2';
    };
    readonly large: {
        readonly font: 'base';
        readonly padding: '2.5';
        readonly diameter: '2.5';
    };
};
type BadgeContentProps = {
    decorateBadge?: (child: ReactNode, value: string, spokenValue: string, testID?: string) => ReactElement | undefined;
    size?: keyof typeof sizes;
    count?: number;
    /** Visible label for counts above 99. The exact count supplies the default accessible name. */
    overflowLabel?: string;
    dot?: boolean;
};
export type BadgeProps = GetProps<typeof BadgeFrame> & BadgeContentProps;
export declare const Badge: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "placement" | "variant" | keyof BadgeContentProps | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "placement" | "variant"> & Omit<import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, "placement" | "variant">> & import("../../../styling/types/types.js").WithFlatVariantValues<{
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & BadgeContentProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}, "placement" | "variant" | keyof BadgeContentProps | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase>, import("../../../styling/types/types.js").StaticConfigPublic>;
export {};
//# sourceMappingURL=badge.parts.d.ts.map