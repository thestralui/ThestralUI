/**
 * Every `${...}` hole replaced by one opaque word, so a printed program can be
 * re-parsed as a program. Brace matching, not a regex: an interpolated expression
 * can hold braces of its own (`${`accent${n}`}`).
 */
export declare function sanitize(text: string): string;
//# sourceMappingURL=sanitize.d.ts.map