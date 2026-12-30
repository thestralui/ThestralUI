export interface GrammarDecision {
    syntax: string;
    decision: 'keep' | 'drop';
    reason: string;
}
export declare function formatGrammarTable(grammarDecisions: readonly GrammarDecision[]): string;
//# sourceMappingURL=table.d.ts.map