import type { DedupedThemes, RulesToInsert, TokensParsed } from '../types.js';
export { getThemeNameFromSelector } from './hydrateThemes.js';
export { getCSSState, withCSSRequest, setNonce } from './requestStore.js';
export { getAllRules, getAllSelectors, getRulesForIdentifier, shouldInsertStyleRules, stopAccumulatingRules, updateRules, wrapStyleRules, } from './styleOutput.js';
export declare function insertStyleRules(rulesToInsert: RulesToInsert): void;
export declare function scanAllSheets(collectThemes?: boolean, tokens?: TokensParsed): DedupedThemes | undefined;
//# sourceMappingURL=insertStyleRule.d.ts.map