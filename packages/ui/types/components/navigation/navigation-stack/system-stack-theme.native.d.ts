import type { createNativeNavigationTheme } from './use-native-navigation-theme.js';
export declare function systemStackTheme(theme: ReturnType<typeof createNativeNavigationTheme>): {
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
//# sourceMappingURL=system-stack-theme.native.d.ts.map