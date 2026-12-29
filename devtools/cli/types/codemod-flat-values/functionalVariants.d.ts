import { type ObjectLiteralExpression, type SourceFile } from 'ts-morph';
import type { Flag } from './convert.js';
export interface RequiredTypeImport {
    module: 'thestralui' | 'thestralui/styling';
    name: string;
    localName: string;
}
export interface FunctionalVariantReport {
    label: string;
    line: number;
    before: string;
    after: string;
    converted: boolean;
    flags: Flag[];
    draft: string | null;
    notes: string[];
}
export interface FunctionalVariantConversion {
    sites: FunctionalVariantReport[];
    requiredTypeImports: RequiredTypeImport[];
}
export declare function convertFunctionalVariants(config: ObjectLiteralExpression, label: string, write: boolean): FunctionalVariantConversion;
export declare function addFunctionalVariantTypeImports(sourceFile: SourceFile, imports: readonly RequiredTypeImport[]): void;
//# sourceMappingURL=functionalVariants.d.ts.map