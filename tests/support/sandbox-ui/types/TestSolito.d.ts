import React from 'react';
import type { LinkProps } from 'solito/link';
import type { AnchorProps } from 'thestralui';
export type TextLinkProps = Pick<LinkProps, 'href' | 'target'> & AnchorProps;
export declare const TextLink: React.ForwardRefExoticComponent<Pick<LinkProps, "href" | "target"> & Omit<import("thestralui").TextNonStyleProps, "size"> & Omit<import("thestralui/styling").WithThemeValues<Omit<import("thestralui/styling").TextStylePropsBase, "size">> & import("thestralui/styling").WithFlatVariantValues<{
    size?: import("thestralui/styling").GetFontSizedInput | undefined;
}> & import("thestralui/styling").WithShorthands<import("thestralui/styling").WithThemeValues<import("thestralui/styling").TextStylePropsBase>>, keyof import("thestralui").TextNonStyleProps> & import("thestralui").AnchorExtraProps & React.RefAttributes<HTMLAnchorElement>>;
//# sourceMappingURL=TestSolito.d.ts.map