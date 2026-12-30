import { type Expression } from 'ts-morph';
import { type ModifierRegistryView } from './grammar.js';
export declare function unwrapExpression(expression: Expression): Expression;
export declare function numericValue(expression: Expression): number | null;
/** the statically known value of a legacy condition object leaf */
export declare function staticLeafValue(expression: Expression): {
    found: true;
    value: unknown;
} | null;
type LiteralKind = 'number' | 'string' | 'nullish';
interface TreeError {
    code: string;
    message: string;
}
export interface LiteralTree {
    kind: LiteralKind;
    /** the expression source with legacy token spellings rewritten */
    text: string;
    /** original string literal chunks, for migrations that need authored names */
    strings: readonly string[];
    /** set when a token spelling in the tree has no flat name */
    error: TreeError | null;
}
/**
 * The expression as a tree of literals, or null when any leaf is computed. Every
 * literal is reprinted, which is what strips `$` from token spellings.
 */
export declare function literalTree(expression: Expression, registry: ModifierRegistryView): LiteralTree | null;
export interface RuntimeType {
    kind: 'number' | 'string' | 'unknown';
    /** every string literal the type can be, or null when the set is open */
    literals: readonly string[] | null;
}
/** what the type checker can prove the expression evaluates to */
export declare function runtimeType(expression: Expression): RuntimeType;
export declare function compact(text: string): string;
export {};
//# sourceMappingURL=expressions.d.ts.map