export interface Variable<A = any> {
    isVar: true;
    variable?: string;
    val: A;
    name: string;
    key: string;
    needsPx?: boolean;
}
/**
 * Type for the px helper object that indicates a token value needs px units
 */
export interface PxValue {
    val: number;
    needsPx: true;
}
export type ColorScheme = 'light' | 'dark';
export type VariableVal = number | string | Variable | VariableValGeneric | PxValue;
export type VariableValIn = string | number | PxValue;
export type GenericVariables = {
    [key: string]: VariableValIn | {
        light: VariableValIn;
        dark: VariableValIn;
    };
};
type GenericKey = string;
export type CreateTokens<Val extends VariableVal = VariableVal> = Record<string, {
    [key: GenericKey]: Val;
}> & {
    color?: {
        [key: GenericKey]: Val;
    };
    space?: {
        [key: GenericKey]: Val;
    };
    size?: {
        [key: GenericKey]: Val;
    };
    radius?: {
        [key: GenericKey]: Val;
    };
    zIndex?: {
        [key: GenericKey]: Val;
    };
};
export type TokenCategories = 'color' | 'space' | 'size' | 'radius' | 'zIndex';
export type VariableValGeneric = {
    __generic: 1;
};
export type CreateShorthands = {
    [key: string]: string;
};
export type GenericShorthands = {};
/** one rung of the control ladder: token keys, plus optional pinned geometry */
export type SizeRecipe = {
    fontSize: string;
    /**
     * the type-scale key the square controls (checkbox, radio, switch) size
     * from. Usually the rung's own name, but text deliberately steps down at
     * `md`/`lg` so buttons are not chunky while the squares stay on-scale.
     */
    controlFontSize: string;
    paddingInline: string;
    paddingBlock: string;
    gap: string;
    radius: string;
    /**
     * explicit rung geometry, skipping derivation. For scales whose keys
     * cannot derive the ladder (v5's numeric scales pin the frozen heights
     * here so v5 apps never resize).
     */
    px?: {
        height: number;
        icon: number;
        square: number;
    };
};
/**
 * the user-configurable control ladder. Rung names become the accepted
 * `size` values (see ComponentSize); the px derivations in resolveSizing are
 * fixed formulas over the rung's tokens.
 */
export type GenericSizing = {
    default: string;
    sizes: Record<string, SizeRecipe>;
};
export type FontWeightValues = `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}00` | 'bold' | 'normal';
export type MediaQueryObject = {
    [key: string]: string | number;
};
export type PropMappedValue = [string, any, any?, string?][] | undefined;
export type ResolveVariableAs = 'auto' | 'value' | 'variable' | 'none' | 'web' | 'except-theme';
export type FontSchema<Key extends PropertyKey, Style, Transform> = {
    size: {
        [key in Key]: number | Variable;
    };
    family?: string | Variable;
    lineHeight?: Partial<{
        [key in Key]: number | `${string | number}px` | `${number}` | Variable;
    }> | undefined;
    letterSpacing?: Partial<{
        [key in Key]: number | Variable;
    }> | undefined;
    weight?: Partial<{
        [key in Key]: number | string | Variable;
    }> | undefined;
    style?: Partial<{
        [key in Key]: Style | Variable;
    }> | undefined;
    transform?: Partial<{
        [key in Key]: Transform | Variable;
    }> | undefined;
    color?: Partial<{
        [key in Key]: string | Variable;
    }> | undefined;
    face?: Partial<{
        [key in FontWeightValues]: {
            normal?: string;
            italic?: string;
        };
    }> | undefined;
};
export type TokenColor<Color> = string | Color | Variable;
export type StyleConfig<Fonts, Tokens, Media, Settings, Color> = {
    shorthands?: CreateShorthands;
    media?: Media;
    fonts?: Fonts;
    tokens?: Tokens;
    themes?: {
        [key: string]: {
            [key: string]: number | TokenColor<Color>;
        };
    };
    /**
     * Custom variables: merged into every base theme at createThestralUI time, so
     * they resolve like theme keys everywhere (bare names in style props, useTheme(),
     * CSS variable emission) and can be redefined per-subtree via `<Theme>` props.
     * Values may reference theme keys or tokens by bare name or
     * be literals; per-scheme values via { light, dark }.
     */
    variables?: GenericVariables;
    /** Increased contrast overrides by theme name. Descendant themes inherit the overrides.
     * A value may be a literal colour or another colour key in the current theme. */
    highContrastThemes?: Record<string, Record<string, string>>;
    settings?: Partial<Settings>;
    /**
     * the control size ladder: rung names become the accepted `size` values.
     * Spread `defaultSizing` and override `sizes` to add or retune rungs; the
     * px derivations are fixed formulas over each rung's tokens.
     */
    sizing?: GenericSizing;
};
/**
 * Narrow copied from ts-toolbelt
 * https://github.com/millsp/ts-toolbelt/blob/master/sources/Function/Narrow.ts
 */
export type Try<A1, A2, Catch = never> = A1 extends A2 ? A1 : Catch;
type Narrowable = string | number | bigint | boolean;
type NarrowRaw<A> = (A extends [] ? [] : never) | (A extends Narrowable ? A : never) | {
    [K in keyof A]: A[K] extends Function ? A[K] : NarrowRaw<A[K]>;
};
export type Narrow<A> = Try<A, [], NarrowRaw<A>>;
type GenericFontKey = string | number | symbol;
export type GenericFont<Key extends GenericFontKey = GenericFontKey> = FontSchema<Key, 'normal' | 'italic' | undefined, 'none' | 'capitalize' | 'uppercase' | 'lowercase' | undefined>;
export type FillInFont<A extends GenericFont, DefaultKeys extends string | number> = {
    family: string;
    lineHeight: FillInFontValues<A, 'lineHeight', DefaultKeys>;
    weight: FillInFontValues<A, 'weight', DefaultKeys>;
    letterSpacing: FillInFontValues<A, 'letterSpacing', DefaultKeys>;
    size: FillInFontValues<A, 'size', DefaultKeys>;
    style: FillInFontValues<A, 'style', DefaultKeys>;
    transform: FillInFontValues<A, 'transform', DefaultKeys>;
    color: FillInFontValues<A, 'color', DefaultKeys>;
    face: Partial<A['face']>;
};
type FillInFontValues<A extends GenericFont, K extends keyof A, DefaultKeys extends string | number> = keyof A[K] extends GenericFontKey ? {
    [Key in DefaultKeys]: A[K][any];
} : {
    [Key in keyof A[K] | DefaultKeys]: Key extends keyof A[K] ? Exclude<A[K][Key], Variable> : any;
};
export {};
//# sourceMappingURL=schema.d.ts.map