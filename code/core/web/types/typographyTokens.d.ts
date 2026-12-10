type Platform = 'ios' | 'android' | 'web';
type Weight = '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
type TextStyle = 'caption2' | 'caption1' | 'footnote' | 'subheadline' | 'callout' | 'body' | 'headline' | 'title3' | 'title2' | 'title1' | 'largeTitle';
interface RoleDefinition {
    family: 'body' | 'heading';
    size: number;
    wideSize: number;
    weight: Weight;
    leading: number;
    letterSpacing: number;
    textStyle: TextStyle;
    materialRole: string;
    maxFontSizeMultiplier: number;
}
declare const roles: {
    eyebrow: RoleDefinition;
    caption: RoleDefinition;
    footnote: RoleDefinition;
    label: RoleDefinition;
    subheadline: RoleDefinition;
    body: RoleDefinition;
    title: RoleDefinition;
    display: RoleDefinition;
    hero: RoleDefinition;
};
export type TypographyRole = keyof typeof roles;
export interface TypographyOptions {
    /** BCP 47 content language, including any explicit script subtag. */
    language?: string;
    platform?: Platform;
    /** Increase the role weight when the user requests heavier text. */
    boldText?: boolean;
    bodyFamily?: string;
    headingFamily?: string;
    wide?: boolean;
    scale?: number;
    roles?: Partial<Record<TypographyRole, Partial<RoleDefinition>>>;
}
/** The preview factor changes the base metrics. The OS user preference still applies once. */
export declare function getTypography(name: TypographyRole, options?: TypographyOptions, layout?: 'compactTab'): {
    family: string;
    size: number;
    weight: Weight;
    lineHeight: number;
    letterSpacing: number;
    textStyle: TextStyle;
    materialRole: string;
    maxFontSizeMultiplier: number;
    style: {
        fontFamily: string | undefined;
        fontSize: number;
        fontWeight: Weight;
        lineHeight: number;
        letterSpacing: number;
    };
    textProps: {
        allowFontScaling: boolean;
        dynamicTypeRamp: TextStyle;
        maxFontSizeMultiplier: number;
    };
};
export {};
//# sourceMappingURL=typographyTokens.d.ts.map