import type { GenericVariables, Variable } from './styleSchema.js';
import { type VariableIn } from './tokenRules.js';
export declare function mergeConfigVariablesIntoTheme(theme: Record<string, Variable>, themeName: string, variables: GenericVariables, lookup: (key: string) => Variable | undefined, getAuthoredThemeScheme: (theme: unknown) => string | undefined, createVariable: (input: VariableIn) => Variable, warnOnce: (key: string, msg: string) => void): void;
//# sourceMappingURL=themeVariables.d.ts.map