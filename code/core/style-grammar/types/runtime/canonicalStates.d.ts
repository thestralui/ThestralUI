export type CoreStateModifierName = "hover" | "press" | "focus" | "focus-visible" | "focus-within" | "disabled" | "enter" | "exit";
export declare const coreStateModifierNames: readonly CoreStateModifierName[];
export declare const canonicalStateModifierNames: readonly string[];
export declare const stateModifierSelectors: readonly string[];
export declare const stateModifierNames: readonly string[];
/** the shared identifier rule for parameterized modifier names */
export declare function isModifierName(text: string, start: number, end: number): boolean;
/** canonical spelling used by every clause identity and matching consumer */
export declare function canonicalClauseModifier(name: string, modifierAliases?: Readonly<Record<string, string>>): string;

//# sourceMappingURL=canonicalStates.d.ts.map