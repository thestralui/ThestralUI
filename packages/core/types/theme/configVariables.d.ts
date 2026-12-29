import type { GenericVariables, Variable } from '../style/config/schema.js';
import { type VariableIn } from '../style/config/tokens.js';
export declare function mergeConfigVariablesIntoTheme(theme: Record<string, Variable>, themeName: string, variables: GenericVariables, lookup: (key: string) => Variable | undefined, getAuthoredThemeScheme: (theme: unknown) => string | undefined, createVariable: (input: VariableIn) => Variable, warnOnce: (key: string, msg: string) => void): void;
//# sourceMappingURL=configVariables.d.ts.map