export declare const hasDocument: () => boolean;
type Owner = HTMLTemplateElement['ownerDocument'];
export declare function getCurrentDocument(node?: {
    ownerDocument: Owner;
} | null): Owner | undefined;
export declare function perDocument<T extends object>(create: () => T): () => T;
export declare function getDocumentSheets(): never[] | StyleSheetList;
export declare function getRootStyle(): CSSStyleDeclaration | null;
export declare function getCSSLayer(): string;
export declare function createRuntimeSheet(nonce: string): CSSGroupingRule | CSSStyleSheet | null;
export declare function writeFontStyle(name: string, fontVars: string[]): void;
export declare function claimThemeClass(theme: string, marker?: HTMLTemplateElement, placement?: 'html' | 'body'): () => void;
export declare function writeThemeOverride(css: string, nonce: string): HTMLStyleElement | undefined;
export {};
//# sourceMappingURL=browserStyles.d.ts.map