import React from 'react';
import type { LinkProps } from 'solito/link';
import type { AnchorProps } from 'thestralui';
export type TextLinkProps = Pick<LinkProps, 'href' | 'target'> & AnchorProps;
export declare const TextLink: React.ForwardRefExoticComponent<Pick<LinkProps, "href" | "target"> & Omit<import("thestralui").TextNonStyleProps, "size"> & Omit<import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").TextStylePropsBase, "size">> & import("@thestralui/web").WithFlatVariantValues<{
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").TextStylePropsBase>>, keyof import("thestralui").TextNonStyleProps> & import("thestralui").AnchorExtraProps & React.RefAttributes<HTMLAnchorElement>>;
//# sourceMappingURL=TestSolito.d.ts.map