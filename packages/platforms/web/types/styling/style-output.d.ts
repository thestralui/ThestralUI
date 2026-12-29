import type { RulesToInsert } from '@thestralui/contracts/styling/style-output';
export declare const getAllSelectors: () => Record<string, string>;
export declare const getRulesForIdentifier: (identifier: string) => string[];
export declare function getAllRules(): string[];
export declare function wrapStyleRules(css: string): string;
export declare function stopAccumulatingRules(): () => void;
export declare function updateRules(identifier: string, rules: string[]): boolean;
export declare function registerLiveRules(identifier: string, rules: string[]): () => void;
export declare function insertRules(rulesToInsert: RulesToInsert, report: (detail: {
    identifier: string;
    selector: string;
    target: string;
}) => void): void;
export declare function shouldInsertStyleRules(identifier: string): boolean;
//# sourceMappingURL=style-output.d.ts.map