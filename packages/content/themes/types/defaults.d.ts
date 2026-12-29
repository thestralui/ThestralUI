import type { ColorTokenName } from './tokens.js';
export declare const shades: readonly [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
export declare const shadows: {
    readonly light: {
        readonly 'shadow-1': 'rgba(0, 0, 0, 0.03)';
        readonly 'shadow-2': 'rgba(0, 0, 0, 0.06)';
        readonly 'shadow-3': 'rgba(0, 0, 0, 0.1)';
        readonly 'shadow-4': 'rgba(0, 0, 0, 0.17)';
        readonly 'shadow-5': 'rgba(0, 0, 0, 0.26)';
        readonly 'shadow-6': 'rgba(0, 0, 0, 0.36)';
        readonly 'shadow-7': 'rgba(0, 0, 0, 0.5)';
    };
    readonly dark: {
        readonly 'shadow-1': 'rgba(0, 0, 0, 0.15)';
        readonly 'shadow-2': 'rgba(0, 0, 0, 0.23)';
        readonly 'shadow-3': 'rgba(0, 0, 0, 0.33)';
        readonly 'shadow-4': 'rgba(0, 0, 0, 0.45)';
        readonly 'shadow-5': 'rgba(0, 0, 0, 0.65)';
        readonly 'shadow-6': 'rgba(0, 0, 0, 0.8)';
        readonly 'shadow-7': 'rgba(0, 0, 0, 0.9)';
    };
};
export type ShadowName = keyof (typeof shadows)['light'];
export type Shade = (typeof shades)[number];
type PaletteFromToken<Token> = Token extends `${infer Name}-${Shade}` ? Name : never;
export type Palette = PaletteFromToken<ColorTokenName>;
export type Scheme = 'light' | 'dark';
export type Level = 1 | 2 | 3 | 4;
export declare const semanticThemeKeys: readonly ['background', 'background-hover', 'background-press', 'background-focus', 'background-active', 'border-color', 'border-color-hover', 'border-color-press', 'border-color-focus', 'color', 'color-hover', 'color-press', 'color-focus', 'placeholder-color', 'outline-color', 'shadow-color', 'accent-background', 'accent-color'];
export type SemanticThemeKey = (typeof semanticThemeKeys)[number] | 'border-color-disabled';
export type ThemeScale<TokenName extends string = ColorTokenName> = Record<Exclude<SemanticThemeKey, 'shadow-color' | 'border-color-disabled'>, Shade | TokenName> & {
    'shadow-color': ShadowName;
};
export declare const light: {
    readonly background: 50;
    readonly 'background-hover': 'white';
    readonly 'background-press': 100;
    readonly 'background-focus': 'white';
    readonly 'background-active': 'white';
    readonly 'border-color': 200;
    readonly 'border-color-hover': 300;
    readonly 'border-color-press': 200;
    readonly 'border-color-focus': 300;
    readonly color: 950;
    readonly 'color-hover': 950;
    readonly 'color-press': 950;
    readonly 'color-focus': 950;
    readonly 'placeholder-color': 600;
    readonly 'outline-color': 400;
    readonly 'shadow-color': 'shadow-3';
    readonly 'accent-background': 'brand-600';
    readonly 'accent-color': 'brand-50';
};
export declare const dark: {
    readonly 'outline-color': 400;
    readonly 'accent-background': 'brand-600';
    readonly 'accent-color': 'brand-50';
    readonly background: 950;
    readonly 'background-hover': 900;
    readonly 'background-press': 'black';
    readonly 'background-focus': 900;
    readonly 'background-active': 900;
    readonly 'border-color': 800;
    readonly 'border-color-hover': 700;
    readonly 'border-color-press': 800;
    readonly 'border-color-focus': 700;
    readonly color: 50;
    readonly 'color-hover': 50;
    readonly 'color-press': 50;
    readonly 'color-focus': 50;
    readonly 'placeholder-color': 500;
    readonly 'shadow-color': 'shadow-3';
};
export declare const boldLight: {
    readonly background: 600;
    readonly 'background-hover': 500;
    readonly 'background-press': 700;
    readonly 'background-focus': 500;
    readonly 'background-active': 500;
    readonly 'border-color': 700;
    readonly 'border-color-hover': 600;
    readonly 'border-color-press': 700;
    readonly 'border-color-focus': 600;
    readonly color: 50;
    readonly 'color-hover': 50;
    readonly 'color-press': 50;
    readonly 'color-focus': 50;
    readonly 'placeholder-color': 200;
    readonly 'outline-color': 400;
    readonly 'shadow-color': 'shadow-3';
    readonly 'accent-background': 'brand-50';
    readonly 'accent-color': 'brand-700';
};
export declare const boldDark: {
    readonly color: 50;
    readonly 'color-hover': 50;
    readonly 'color-press': 50;
    readonly 'color-focus': 50;
    readonly 'placeholder-color': 200;
    readonly 'outline-color': 400;
    readonly 'accent-background': 'brand-50';
    readonly 'accent-color': 'brand-700';
    readonly background: 500;
    readonly 'background-hover': 400;
    readonly 'background-press': 600;
    readonly 'background-focus': 400;
    readonly 'background-active': 400;
    readonly 'border-color': 600;
    readonly 'border-color-hover': 500;
    readonly 'border-color-press': 600;
    readonly 'border-color-focus': 500;
    readonly 'shadow-color': 'shadow-3';
};
export declare const tintLight: {
    readonly background: 100;
    readonly 'background-hover': 50;
    readonly 'background-press': 200;
    readonly 'background-focus': 50;
    readonly 'background-active': 50;
    readonly 'border-color': 300;
    readonly 'border-color-hover': 400;
    readonly 'border-color-press': 300;
    readonly 'border-color-focus': 400;
    readonly color: 700;
    readonly 'color-hover': 700;
    readonly 'color-press': 700;
    readonly 'color-focus': 700;
    readonly 'placeholder-color': 400;
    readonly 'outline-color': 400;
    readonly 'shadow-color': 'shadow-3';
    readonly 'accent-background': 'brand-600';
    readonly 'accent-color': 'brand-50';
};
export declare const tintDark: {
    readonly 'accent-background': 'brand-600';
    readonly 'accent-color': 'brand-50';
    readonly background: 900;
    readonly 'background-hover': 800;
    readonly 'background-press': 950;
    readonly 'background-focus': 800;
    readonly 'background-active': 800;
    readonly 'border-color': 700;
    readonly 'border-color-hover': 600;
    readonly 'border-color-press': 700;
    readonly 'border-color-focus': 600;
    readonly color: 200;
    readonly 'color-hover': 200;
    readonly 'color-press': 200;
    readonly 'color-focus': 200;
    readonly 'placeholder-color': 500;
    readonly 'outline-color': 600;
    readonly 'shadow-color': 'shadow-3';
};
export declare const levelSteps: readonly [0, 1, 2, 3];
export declare const tintSteps: readonly [0, 1, 2, 2];
export declare const tintType: {
    readonly light: readonly [700, 800, 900, 900];
    readonly dark: readonly [200, 100, 50, 50];
};
export declare function defaultTree<Children, Context extends {
    parent: Record<string, unknown>;
}, TintChildren = Children>(levels: {
    (): Children;
    (max: 3): TintChildren;
}): {
    readonly light: {
        readonly scheme: 'light';
        readonly palette: 'mauve';
    };
    readonly dark: {
        readonly scheme: 'dark';
        readonly palette: 'mauve';
    };
    readonly children: Readonly<Children> & {
        readonly accent: {
            readonly palette: 'brand';
            readonly treatment: 'tint';
            readonly children: TintChildren;
        };
        readonly brand: ({ parent }: Context) => {
            scheme: string;
            children: Children;
        };
        readonly inverse: ({ parent }: Context) => {
            scheme: string;
            children: Children;
        };
        readonly active: {
            readonly active: true;
            readonly children: Children;
        };
        readonly black: {
            readonly scheme: 'dark';
            readonly children: Children;
        };
        readonly white: {
            readonly scheme: 'light';
            readonly children: Children;
        };
        readonly red: {
            readonly palette: 'red';
            readonly treatment: 'tint';
            readonly children: TintChildren;
        };
        readonly yellow: {
            readonly palette: 'yellow';
            readonly treatment: 'tint';
            readonly children: TintChildren;
        };
        readonly green: {
            readonly palette: 'green';
            readonly treatment: 'tint';
            readonly children: TintChildren;
        };
    };
};
export {};
//# sourceMappingURL=defaults.d.ts.map