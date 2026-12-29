import { type GetProps } from '@thestralui/core';
import type { ReactElement, ReactNode } from 'react';
declare const BadgeFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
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
export declare const Badge: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "placement" | "variant" | keyof BadgeContentProps | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "placement" | "variant"> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, "placement" | "variant">> & import("@thestralui/core").WithFlatVariantValues<{
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & BadgeContentProps, import("@thestralui/core").StackStyleBase, Omit<{
    placement?: "top-end" | "top-start" | undefined;
    variant?: "outline" | "soft" | "solid" | undefined;
}, "placement" | "variant" | keyof BadgeContentProps | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export {};
//# sourceMappingURL=Badge.d.ts.map