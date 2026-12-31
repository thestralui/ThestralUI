import type { FontLanguageProps } from '../types/types.js';
export declare const LanguageClasses: import("react").Context<Record<string, string>>;
export declare function languageScopeProps(classes: Record<string, string>): {
    readonly className: string;
    readonly style: {
        readonly display: 'contents';
    };
};
export declare const FontLanguage: (({ children, ...props }: FontLanguageProps) => import("react").JSX.Element) & {
    displayName: string;
};
//# sourceMappingURL=FontLanguage.d.ts.map