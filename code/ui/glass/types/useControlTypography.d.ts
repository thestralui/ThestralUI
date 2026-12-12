import type { GlassButtonProps } from './types.js';
import { type TypographyRole } from '@thestralui/web/typography';
export declare function useControlTypography(role?: TypographyRole): {
    token: {
        family: string;
        size: number;
        weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
        textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        materialRole: string;
        maxFontSizeMultiplier: number;
    } | {
        family: string;
        size: number;
        weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
        textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        materialRole: string;
        maxFontSizeMultiplier: number;
        baseWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
    };
    style: {
        fontFamily: string | undefined;
        fontSize: number;
        fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
    };
    text: {
        allowFontScaling: boolean;
        dynamicTypeRamp: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        maxFontSizeMultiplier: number;
        style: {
            fontFamily: string | undefined;
            fontSize: number;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            letterSpacing: number;
            lineHeight: number;
        };
    };
};
export declare function useButtonTypography({ size, typographyRole, }: Pick<GlassButtonProps, 'size' | 'typographyRole'>): {
    token: {
        family: string;
        size: number;
        weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
        textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        materialRole: string;
        maxFontSizeMultiplier: number;
    } | {
        family: string;
        size: number;
        weight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
        textStyle: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        materialRole: string;
        maxFontSizeMultiplier: number;
        baseWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
    };
    style: {
        fontFamily: string | undefined;
        fontSize: number;
        fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        lineHeight: number;
        letterSpacing: number;
    };
    text: {
        allowFontScaling: boolean;
        dynamicTypeRamp: "body" | "callout" | "caption1" | "caption2" | "footnote" | "headline" | "largeTitle" | "subheadline" | "title1" | "title2" | "title3";
        maxFontSizeMultiplier: number;
        style: {
            fontFamily: string | undefined;
            fontSize: number;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            letterSpacing: number;
            lineHeight: number;
        };
    };
};
//# sourceMappingURL=useControlTypography.d.ts.map