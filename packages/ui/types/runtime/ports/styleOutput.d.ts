import type { StyleRules } from '@thestralui/contracts/styling/style-output';
export declare let shouldInsertStyleRules: StyleRules['shouldInsertStyleRules'];
export declare let insertStyleRules: StyleRules['insertStyleRules'];
export declare let getRulesForIdentifier: (identifier: string) => string[];
export declare let stopAccumulatingRules: () => () => void;
export declare let updateRules: (identifier: string, rules: string[]) => boolean;
export declare function bindStyleOutput(host: {
    shouldInsertStyleRules: typeof shouldInsertStyleRules;
    insertStyleRules: typeof insertStyleRules;
    getRulesForIdentifier: typeof getRulesForIdentifier;
    stopAccumulatingRules: typeof stopAccumulatingRules;
    updateRules: typeof updateRules;
}): void;
//# sourceMappingURL=styleOutput.d.ts.map