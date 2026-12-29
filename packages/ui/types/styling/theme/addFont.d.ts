import type { CreateThestralUIProps } from '../public.js';
type FontDefinition = NonNullable<CreateThestralUIProps['fonts']>[string];
export declare function addFont(props: {
    fontFamilyName: string;
    fontFamily: FontDefinition;
    insertCSS?: boolean;
    update?: boolean;
}): {
    fontFamily: import("@thestralui/core/style/config/schema").GenericFont;
    fontFamilyToken?: undefined;
    fontDeclaration?: undefined;
} | {
    readonly fontFamily?: undefined;
    fontFamilyToken: import("@thestralui/core/style/config/schema").GenericFont;
    fontDeclaration: {
        [x: string]: {
            name: string;
            declarations: string[];
            language: string;
        };
    };
} | undefined;
export {};
//# sourceMappingURL=addFont.d.ts.map