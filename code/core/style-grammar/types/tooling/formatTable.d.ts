export interface GrammarDecision {
	syntax: string;
	decision: "keep" | "drop";
	reason: string;
}
export declare function formatGrammarTable(grammarDecisions: readonly GrammarDecision[]): string;

//# sourceMappingURL=formatTable.d.ts.map