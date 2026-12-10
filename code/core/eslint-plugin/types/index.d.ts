import type { Rule } from "eslint";
export declare const validFlatValues: Rule.RuleModule;
export interface ThestralUIEslintRules {
	"valid-flat-values": Rule.RuleModule;
}
/** The app guard rules that `configs.app` turns on. */
export interface ThestralUIGuardRules {
	"no-foreign-ui": Rule.RuleModule;
	"no-glass-in-list": Rule.RuleModule;
	"no-layered-glass": Rule.RuleModule;
	"no-host-elements": Rule.RuleModule;
	"no-nested-glass": Rule.RuleModule;
	"no-style-overrides": Rule.RuleModule;
	"require-icon-button-label": Rule.RuleModule;
	"strict-tokens": Rule.RuleModule;
}
export interface ThestralUIEslintPlugin {
	meta: {
		name: string;
	};
	rules: ThestralUIEslintRules;
}
export declare const rules: ThestralUIEslintRules & ThestralUIGuardRules;
declare const plugin: ThestralUIEslintPlugin;
export interface ThestralUIEslintConfig {
	name: string;
	plugins: {
		thestralui: ThestralUIEslintPlugin;
	};
	rules: Record<string, "error" | "warn">;
}
/** Flat-config presets. `app` keeps product code on ThestralUI components and tokens. */
export declare const configs: {
	app: ThestralUIEslintConfig;
};
export default plugin;

//# sourceMappingURL=index.d.ts.map