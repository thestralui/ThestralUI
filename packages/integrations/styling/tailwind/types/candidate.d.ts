import { type FrontendClassPlan, type FrontendClassSink, type StyleFrontendConfig } from '@thestralui/contracts/styling/syntax';
export declare function getTailwindClassPlan(candidate: string, config: StyleFrontendConfig): FrontendClassPlan;
export declare function resolveTailwindCandidate(candidate: string, config: StyleFrontendConfig, sink: FrontendClassSink): boolean | null;
export declare function resolveTailwindClassName(className: string, config: StyleFrontendConfig): Record<string, any>;
//# sourceMappingURL=candidate.d.ts.map