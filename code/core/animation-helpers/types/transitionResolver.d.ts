import type { ResolvedTransition } from "./resolveTransition.js";
export type TransitionResolver = {
	resolve: (value: any, options: {
		animations?: any;
	}) => ResolvedTransition;
	toCSS: (resolved: ResolvedTransition) => string | undefined;
};
export declare function setTransitionResolver(next: TransitionResolver): void;
export declare function getTransitionResolver(): TransitionResolver | null;

//# sourceMappingURL=transitionResolver.d.ts.map