import type { GetCSSState } from '../../styling/design-system.js';
export type RuleStore = {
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
export declare const ruleStore: () => RuleStore;
export declare function withCSSRequest<T>(render: () => T): T;
export declare function getCSSState(session: GetCSSState, cursors?: WeakMap<GetCSSState, GetCSSState>): GetCSSState;
export declare function getStyleNonce(): string;
export declare function setNonce(value: string): void;
export declare function getRequestTags(): undefined;
//# sourceMappingURL=request-store.d.ts.map