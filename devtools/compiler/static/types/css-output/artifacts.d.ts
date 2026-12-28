import type { ThestralUICompilerHostOptions } from '../compilerHost.js';
import type { StyleSplit } from '../codegen/branches.js';
export declare function createStyleExtractor(StyleObjectIdentifier: number, StyleObjectRules: number): (split: StyleSplit, props: Record<string, unknown>, config: ThestralUICompilerHostOptions['thestraluiConfig'], includeRuntimeBase?: boolean, hasStyleFrontend?: boolean) => {
    className: string;
    css: string[];
};
//# sourceMappingURL=artifacts.d.ts.map