import type { FontLanguageProps } from '../types/types.js';
export declare const LanguageClasses: import("react").Context<Record<string, string>>;
export declare function languageScope(children: React.ReactNode, classes: Record<string, string>): import("react").DetailedReactHTMLElement<import("react").HTMLAttributes<HTMLSpanElement> & import("react").RefAttributes<HTMLSpanElement> & {
    [key: `data-${string}`]: string | boolean | undefined;
}, HTMLSpanElement>;
export declare const FontLanguage: (({ children, ...props }: FontLanguageProps) => import("react").JSX.Element) & {
    displayName: string;
};
//# sourceMappingURL=FontLanguage.d.ts.map