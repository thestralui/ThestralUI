import { defaultSizing } from '@thestralui/core/style/expand/sizing';
import type { GenericFont, StyleConfig } from '@thestralui/core/style/config/schema';
import { shorthands, tokens, selectionStyles, settings } from './v6-base.js';
import { v6RemovedThemeNames, v6ThemeNameReplacements } from '@thestralui/core/style-grammar/v6-themes';
export { shorthands, tokens, selectionStyles, settings };
export { defaultSizing };
export { createSystemFont } from './fonts.js';
export { breakpoints, media, mediaQueryDefaultActive } from './media.js';
export { tailwindSource } from './v6-tailwind-scales.generated.js';
export { v6RemovedThemeNames, v6ThemeNameReplacements };
export { toV6Themes, type V6Theme, type V6Themes } from './v6-themes.js';
/**
 * Adds the tailwind type-scale keys (`xs sm base lg xl 2xl ...`) to a font.
 * Wrap any font you pass to a v6 config with it.
 */
export declare function withTailwindTypeScale<F extends {
    size: object;
    lineHeight: object;
}>(font: F): F & {
    size: {
        xs: 12;
        sm: 14;
        base: 16;
        lg: 18;
        xl: 20;
        '2xl': 24;
        '3xl': 30;
        '4xl': 36;
        '5xl': 48;
        '6xl': 60;
        '7xl': 72;
        '8xl': 96;
        '9xl': 128;
    };
    lineHeight: {
        xs: 16;
        sm: 20;
        base: 24;
        lg: 28;
        xl: 28;
        '2xl': 32;
        '3xl': 36;
        '4xl': 40;
        '5xl': 48;
        '6xl': 60;
        '7xl': 72;
        '8xl': 96;
        '9xl': 128;
    };
};
export declare const fonts: {
    body: import("@thestralui/core/style/config/schema").FillInFont<GenericFont, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16> & {
        size: {
            xs: 12;
            sm: 14;
            base: 16;
            lg: 18;
            xl: 20;
            '2xl': 24;
            '3xl': 30;
            '4xl': 36;
            '5xl': 48;
            '6xl': 60;
            '7xl': 72;
            '8xl': 96;
            '9xl': 128;
        };
        lineHeight: {
            xs: 16;
            sm: 20;
            base: 24;
            lg: 28;
            xl: 28;
            '2xl': 32;
            '3xl': 36;
            '4xl': 40;
            '5xl': 48;
            '6xl': 60;
            '7xl': 72;
            '8xl': 96;
            '9xl': 128;
        };
    };
    heading: import("@thestralui/core/style/config/schema").FillInFont<GenericFont, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16> & {
        size: {
            xs: 12;
            sm: 14;
            base: 16;
            lg: 18;
            xl: 20;
            '2xl': 24;
            '3xl': 30;
            '4xl': 36;
            '5xl': 48;
            '6xl': 60;
            '7xl': 72;
            '8xl': 96;
            '9xl': 128;
        };
        lineHeight: {
            xs: 16;
            sm: 20;
            base: 24;
            lg: 28;
            xl: 28;
            '2xl': 32;
            '3xl': 36;
            '4xl': 40;
            '5xl': 48;
            '6xl': 60;
            '7xl': 72;
            '8xl': 96;
            '9xl': 128;
        };
    };
};
export type V6Settings = typeof settings;
type AuthoredThemes = NonNullable<StyleConfig<never, never, never, V6Settings, object>['themes']>;
/**
 * A v6 colors pack: the one seam where color choice enters the config.
 * Themes should be generated from the same palette as the color tokens.
 */
export type V6Colors = {
    themes: AuthoredThemes;
    /** flat named colors added at tokens.color */
    colorTokens?: Record<string, string>;
    /** extra 12-step color scales merged into the light and dark base themes */
    scales?: V6ColorScales;
};
type Twelve<Value> = readonly [
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value,
    Value
];
/** one 12-step scale, light and dark values from step 1 (faintest) to 12 (strongest), keyed `${name}-${step}` */
export type V6ColorScale = {
    light: Twelve<string>;
    dark: Twelve<string>;
};
export type V6ColorScales = Record<string, V6ColorScale>;
type ScaleStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
type ColorScaleThemeKeys<Scales extends V6ColorScales> = {
    [Name in keyof Scales & string as `${Name}-${ScaleStep}`]: string;
};
type WithColorScales<Themes extends Record<string, object>, Scales extends V6ColorScales> = {
    [Name in keyof Themes]: Name extends 'light' | 'dark' ? Themes[Name] & ColorScaleThemeKeys<Scales> : Themes[Name];
};
declare const alignedConfig: {
    media: {
        readonly touchable: {
            pointer: string;
        };
        readonly hoverable: {
            hover: string;
        };
        readonly 'max-xxl': {
            readonly maxWidth: number;
        };
        readonly 'max-xl': {
            readonly maxWidth: number;
        };
        readonly 'max-lg': {
            readonly maxWidth: number;
        };
        readonly 'max-md': {
            readonly maxWidth: number;
        };
        readonly 'max-sm': {
            readonly maxWidth: number;
        };
        readonly 'max-xs': {
            readonly maxWidth: number;
        };
        readonly 'max-xxs': {
            readonly maxWidth: number;
        };
        readonly 'max-xxxs': {
            readonly maxWidth: number;
        };
        readonly 'max-200': {
            readonly maxWidth: number;
        };
        readonly 'max-100': {
            readonly maxWidth: number;
        };
        readonly xxxs: {
            readonly minWidth: number;
        };
        readonly xxs: {
            readonly minWidth: number;
        };
        readonly xs: {
            readonly minWidth: number;
        };
        readonly sm: {
            readonly minWidth: number;
        };
        readonly md: {
            readonly minWidth: number;
        };
        readonly lg: {
            readonly minWidth: number;
        };
        readonly xl: {
            readonly minWidth: number;
        };
        readonly xxl: {
            readonly minWidth: number;
        };
        readonly 'max-height-lg': {
            readonly maxHeight: number;
        };
        readonly 'max-height-md': {
            readonly maxHeight: number;
        };
        readonly 'max-height-sm': {
            readonly maxHeight: number;
        };
        readonly 'max-height-xs': {
            readonly maxHeight: number;
        };
        readonly 'max-height-xxs': {
            readonly maxHeight: number;
        };
        readonly 'max-height-xxxs': {
            readonly maxHeight: number;
        };
        readonly 'max-height-200': {
            readonly maxHeight: number;
        };
        readonly 'max-height-100': {
            readonly maxHeight: number;
        };
        readonly 'height-sm': {
            readonly minHeight: number;
        };
        readonly 'height-md': {
            readonly minHeight: number;
        };
        readonly 'height-lg': {
            readonly minHeight: number;
        };
    };
    shorthands: {
        readonly text: 'textAlign';
        readonly b: 'bottom';
        readonly bg: 'background';
        readonly content: 'alignContent';
        readonly grow: 'flexGrow';
        readonly h: 'height';
        readonly items: 'alignItems';
        readonly justify: 'justifyContent';
        readonly l: 'left';
        readonly m: 'margin';
        readonly maxH: 'maxHeight';
        readonly maxW: 'maxWidth';
        readonly mb: 'marginBottom';
        readonly minH: 'minHeight';
        readonly minW: 'minWidth';
        readonly ml: 'marginLeft';
        readonly mr: 'marginRight';
        readonly mt: 'marginTop';
        readonly mx: 'marginHorizontal';
        readonly my: 'marginVertical';
        readonly p: 'padding';
        readonly pb: 'paddingBottom';
        readonly pl: 'paddingLeft';
        readonly pr: 'paddingRight';
        readonly pt: 'paddingTop';
        readonly px: 'paddingHorizontal';
        readonly py: 'paddingVertical';
        readonly r: 'right';
        readonly rounded: 'borderRadius';
        readonly select: 'userSelect';
        readonly self: 'alignSelf';
        readonly shrink: 'flexShrink';
        readonly t: 'top';
        readonly w: 'width';
        readonly z: 'zIndex';
    };
    fonts: {
        body: import("@thestralui/core/style/config/schema").FillInFont<GenericFont, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16> & {
            size: {
                xs: 12;
                sm: 14;
                base: 16;
                lg: 18;
                xl: 20;
                '2xl': 24;
                '3xl': 30;
                '4xl': 36;
                '5xl': 48;
                '6xl': 60;
                '7xl': 72;
                '8xl': 96;
                '9xl': 128;
            };
            lineHeight: {
                xs: 16;
                sm: 20;
                base: 24;
                lg: 28;
                xl: 28;
                '2xl': 32;
                '3xl': 36;
                '4xl': 40;
                '5xl': 48;
                '6xl': 60;
                '7xl': 72;
                '8xl': 96;
                '9xl': 128;
            };
        };
        heading: import("@thestralui/core/style/config/schema").FillInFont<GenericFont, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16> & {
            size: {
                xs: 12;
                sm: 14;
                base: 16;
                lg: 18;
                xl: 20;
                '2xl': 24;
                '3xl': 30;
                '4xl': 36;
                '5xl': 48;
                '6xl': 60;
                '7xl': 72;
                '8xl': 96;
                '9xl': 128;
            };
            lineHeight: {
                xs: 16;
                sm: 20;
                base: 24;
                lg: 28;
                xl: 28;
                '2xl': 32;
                '3xl': 36;
                '4xl': 40;
                '5xl': 48;
                '6xl': 60;
                '7xl': 72;
                '8xl': 96;
                '9xl': 128;
            };
        };
    };
    settings: {
        mediaQueryDefaultActive: {
            touchable: boolean;
            hoverable: boolean;
            'max-xxl': boolean;
            'max-xl': boolean;
            'max-lg': boolean;
            'max-md': boolean;
            'max-sm': boolean;
            'max-xs': boolean;
            'max-xxs': boolean;
            'max-xxxs': boolean;
            xxxs: boolean;
            xxs: boolean;
            xs: boolean;
            sm: boolean;
            md: boolean;
            lg: boolean;
            xl: boolean;
            xxl: boolean;
            'max-height-sm': boolean;
            'max-height-md': boolean;
            'max-height-lg': boolean;
            'height-sm': boolean;
            'height-md': boolean;
            'height-lg': boolean;
        };
        defaultFont: string;
        fastSchemeChange: true;
        shouldAddPrefersColorThemes: true;
        allowedStyleValues: 'somewhat-strict-web';
        addThemeClassName: 'html';
        onlyAllowShorthands: true;
        styleCompat: 'web';
        selectionStyles: typeof selectionStyles;
    };
    sizing: {
        readonly default: 'md';
        readonly sizes: {
            readonly xs: {
                readonly fontSize: 'xs';
                readonly controlFontSize: 'xs';
                readonly paddingInline: '2';
                readonly paddingBlock: '1';
                readonly gap: '1';
                readonly radius: 'sm';
            };
            readonly sm: {
                readonly fontSize: 'sm';
                readonly controlFontSize: 'sm';
                readonly paddingInline: '3';
                readonly paddingBlock: '1.5';
                readonly gap: '1.5';
                readonly radius: 'md';
            };
            readonly md: {
                readonly fontSize: 'sm';
                readonly controlFontSize: 'base';
                readonly paddingInline: '4';
                readonly paddingBlock: '2';
                readonly gap: '2';
                readonly radius: 'md';
            };
            readonly lg: {
                readonly fontSize: 'base';
                readonly controlFontSize: 'lg';
                readonly paddingInline: '6';
                readonly paddingBlock: '2';
                readonly gap: '2';
                readonly radius: 'md';
            };
            readonly xl: {
                readonly fontSize: 'lg';
                readonly controlFontSize: 'xl';
                readonly paddingInline: '8';
                readonly paddingBlock: '2.5';
                readonly gap: '2.5';
                readonly radius: 'lg';
            };
        };
    };
};
/** Compose the aligned v6 base with a colors pack into a createThestralUI-ready config. */
export declare function createV6Config<Themes extends AuthoredThemes, ColorTokens extends Record<string, string>, Scales extends V6ColorScales = Record<never, V6ColorScale>>(colors: {
    themes: Themes;
    colorTokens: ColorTokens;
    scales?: Scales;
}): typeof alignedConfig & {
    themes: WithColorScales<Themes, Scales>;
    tokens: typeof tokens & {
        color: ColorTokens;
    };
};
export declare function createV6Config<Themes extends AuthoredThemes, Scales extends V6ColorScales = Record<never, V6ColorScale>>(colors: {
    themes: Themes;
    colorTokens?: undefined;
    scales?: Scales;
}): typeof alignedConfig & {
    themes: WithColorScales<Themes, Scales>;
    tokens: typeof tokens;
};
export { sizingTokens } from './v6-base.js';
//# sourceMappingURL=create-v6.d.ts.map