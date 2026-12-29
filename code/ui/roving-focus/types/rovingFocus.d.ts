import type { RefObject } from 'react';
type FocusTarget = ParentNode & HTMLOrSVGElement & {
    closest(selector: string): unknown;
};
export declare function activeElement(node: FocusTarget): unknown;
export declare function focusFirst(candidates: ({
    ref: RefObject<FocusTarget | null>;
} | undefined)[], options?: FocusOptions): void;
export declare function tabDirection(node: {
    closest(selector: string): ParentNode | null;
}): string | undefined;
export {};
//# sourceMappingURL=rovingFocus.d.ts.map