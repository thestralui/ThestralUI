import type { GenericVariables, Variable } from '../style/config/schema';
import { type VariableIn } from '../style/config/tokens';
export declare function mergeConfigVariablesIntoTheme(theme: Record<string, Variable>, themeName: string, variables: GenericVariables, lookup: (key: string) => Variable | undefined, getAuthoredThemeScheme: (theme: unknown) => string | undefined, createVariable: (input: VariableIn) => Variable, warnOnce: (key: string, msg: string) => void): void;
