import type { GetCSSState } from '../../styling/design-system.js';
type RuleStore = {
    rules: Record<string, [text: string, rules: string[]]>;
    sorted?: string[];
    cursors?: WeakMap<GetCSSState, GetCSSState>;
    owner?: number;
    nonce?: string;
    tags?: Map<string, {
        text: string;
        css: string;
    }>;
};
/**
 * Run one server render and all its CSS extractions together. Classic React
 * DOM streams schedule work in child tasks, so establish the request before
 * calling the renderer. Asynchronous callbacks require Node async context.
 */
export declare function withCSSRequest<T>(render: () => T): T;
export declare function getCSSState(session: GetCSSState): GetCSSState;
export declare function ruleStore(write?: boolean): RuleStore;
export declare function getStyleNonce(): string;
export declare function setNonce(_: string): void;
export declare function getRequestTags(): Map<any, any> | undefined;
export {};
//# sourceMappingURL=request-store.d.ts.map