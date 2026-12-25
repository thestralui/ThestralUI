import type { GetCSSState } from './createDesignSystem.js';
import type { DedupedThemes, RulesToInsert, TokensParsed } from '../types.js';
/**
 * Run one server render and all its CSS extractions together. Classic React
 * DOM streams schedule work in child tasks, so establish the request before
 * calling the renderer. Asynchronous callbacks require Node async context.
 */
export declare function withCSSRequest<T>(render: () => T): T;
export declare function getCSSState(session: GetCSSState): GetCSSState;
export declare const getAllSelectors: () => Record<string, string>;
export declare const getRulesForIdentifier: (identifier: string) => string[];
export declare function getAllRules(): string[];
export declare function wrapStyleRules(css: string): string;
export declare function scanAllSheets(collectThemes?: boolean, tokens?: TokensParsed): DedupedThemes | undefined;
export declare function getThemeNameFromSelector(selector: string): string | undefined;
export declare function stopAccumulatingRules(): () => void;
export declare function updateRules(identifier: string, rules: string[]): boolean;
export declare function registerLiveRules(identifier: string, rules: string[]): () => void;
declare let nonce: string;
export { nonce as styleNonce };
export declare function setNonce(_: string): void;
export declare function insertStyleRules(rulesToInsert: RulesToInsert): void;
export declare function shouldInsertStyleRules(identifier: string): boolean;
//# sourceMappingURL=insertStyleRule.d.ts.map