import type { DedupedThemes, RulesToInsert, TokensParsed } from '@thestralui/ui/styling/types/types';
export { getThemeNameFromSelector } from '@thestralui/web/styling/hydrate';
export { getCSSState, withCSSRequest, setNonce, } from '@thestralui/web/server/node/request-store';
export { getAllRules, getAllSelectors, getRulesForIdentifier, shouldInsertStyleRules, stopAccumulatingRules, updateRules, wrapStyleRules, } from '@thestralui/web/styling/style-output';
export declare function insertStyleRules(rulesToInsert: RulesToInsert): void;
export declare function scanAllSheets(collectThemes?: boolean, tokens?: TokensParsed): DedupedThemes | undefined;
//# sourceMappingURL=insertStyleRule.d.ts.map