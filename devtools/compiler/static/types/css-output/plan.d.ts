import type { CandidateInput, DynamicStyleEntry, StaticConfig } from '../decisions/candidate.js';
type Component = CandidateInput['component'];
interface CssRules {
    conditionalClassEntry(entry: DynamicStyleEntry, component: Component): boolean;
    directStyleName(name: string, component: Component): string | null;
    styleOwners(name: string, value: unknown, config: StaticConfig): Set<string> | null;
    dynamicStyleOwners(name: string, config: StaticConfig): Set<string> | null;
    staysLiteral(name: string, value: unknown, config: StaticConfig, cssProperty: string): boolean;
}
export declare function planDynamicStyles(input: CandidateInput, props: Record<string, unknown>, dynamicStyleEntries: DynamicStyleEntry[], enabled: boolean, resolvedCssTransition: string | null, rules: CssRules): {
    dynamicHostStyleProperties: string[] | null;
    inlineOwners: Set<string>;
    inlineMemberOwners: Set<string>;
    inlineCoversAll: boolean;
    webClassEntries: DynamicStyleEntry[];
    supportsWebConditionalClasses: boolean;
};
export type CssPlan = ReturnType<typeof planDynamicStyles>;
export {};
//# sourceMappingURL=plan.d.ts.map