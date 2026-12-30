import { type TypographyOptions } from '../../../styling/typography/typographyTokens.js';
type ThemeTokens = Readonly<Record<string, unknown>>;
export declare function createNativeNavigationTheme(tokens: ThemeTokens, scheme: 'light' | 'dark', typography?: TypographyOptions): {
    dark: boolean;
    colors: {
        primary: string;
        background: string;
        card: string;
        text: string;
        border: string;
        notification: string;
        inactive: string;
    };
    fonts: {
        regular: {
            fontFamily: string;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        };
        medium: {
            fontFamily: string;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        };
        bold: {
            fontFamily: string;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        };
        heavy: {
            fontFamily: string;
            fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
        };
    };
};
export declare function useNativeNavigationTheme(): {
    theme: {
        dark: boolean;
        colors: {
            primary: string;
            background: string;
            card: string;
            text: string;
            border: string;
            notification: string;
            inactive: string;
        };
        fonts: {
            regular: {
                fontFamily: string;
                fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            };
            medium: {
                fontFamily: string;
                fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            };
            bold: {
                fontFamily: string;
                fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            };
            heavy: {
                fontFamily: string;
                fontWeight: "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
            };
        };
    };
    surfaces: {
        hover: string;
        press: string;
        selected: string;
    };
};
export {};
//# sourceMappingURL=use-native-navigation-theme.d.ts.map