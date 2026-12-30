import type { CandidateInput } from './candidate.js';
/**
 * Whether a fast-path element can render inline in its component's render
 * (`Fast.inline(<Fast />)`), and whether that call needs JSX braces. Only when
 * the component's theme scope is provably the element's own: the element sits
 * in its returned JSX, possibly through conditionals and `.map` callbacks,
 * under nothing but fragments and plain views that never open a theme scope.
 */
export declare function nativeInlinePlacement(input: CandidateInput): {
    braces: boolean;
} | null;
//# sourceMappingURL=nativeInlinePlacement.d.ts.map