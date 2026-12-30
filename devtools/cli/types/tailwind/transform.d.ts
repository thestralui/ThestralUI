import { type GrammarConfigView } from '@thestralui/tailwind/tooling';
export interface TransformOptions {
    renameComponents?: boolean;
    rewriteImports?: boolean;
    retainLines?: boolean;
    media?: Record<string, any> | string[];
    components?: string[];
    shorthands?: Record<string, string>;
    tokens?: Record<string, Record<string, any>>;
    fonts?: Record<string, any>;
    themes?: Record<string, Record<string, any>>;
    grammarConfig?: GrammarConfigView;
}
/**
 * find recoverable parse errors in `source` (@babel errorRecovery). returns a short location
 * string for the first error, or null if the source parses cleanly. the CLI uses this to ABORT
 * (transactionally) before writing, so malformed source is never normalized/partially rewritten.
 */
export declare function findParseError(source: string): string | null;
/**
 * converts thestralui JSX source code to tailwind className syntax.
 *
 * input:  <View backgroundColor="red" padding={10} opacity="1 hover:0.8" />
 * output: <div className="bg-[red] p-[10px] opacity-100 hover:opacity-80" />
 */
export declare function thestraluiToTailwind(source: string, options?: TransformOptions): string;
//# sourceMappingURL=transform.d.ts.map