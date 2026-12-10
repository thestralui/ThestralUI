import { type ReactNode } from 'react';
export { useTypographyOptions } from './typographyOptions.js';
import { type TypographyOptions, type TypographyRole } from './typographyTokens.js';
export declare function TypographyProvider({ children, ...options }: TypographyOptions & {
    children?: ReactNode;
}): import("react").FunctionComponentElement<import("react").ProviderProps<TypographyOptions>>;
export declare function useTypography(role: TypographyRole, layout?: 'compactTab'): {
    family: string;
    size: number;
    weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
    lineHeight: number;
    letterSpacing: number;
    textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
    materialRole: string;
    maxFontSizeMultiplier: number;
    style: {
        fontFamily: string | undefined;
        fontSize: number;
        fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
    };
    textProps: {
        allowFontScaling: boolean;
        dynamicTypeRamp: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        maxFontSizeMultiplier: number;
    };
};
//# sourceMappingURL=typographyContext.d.ts.map