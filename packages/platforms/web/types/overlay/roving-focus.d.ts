import type { RefObject } from 'react';
type FocusTarget = ParentNode & HTMLOrSVGElement & {
    closest(selector: string): unknown;
};
export declare function isConnected(node: FocusTarget): boolean;
export declare function shouldRestore(node: FocusTarget): boolean;
export declare function containsTarget(group: FocusTarget, target: unknown): boolean;
export declare function focusButton(node: NonNullable<ParentNode['parentElement']>): void;
export declare function editsText(target: unknown): boolean;
export declare function activeElement(node: FocusTarget): unknown;
export declare function focusFirst(candidates: ({
    ref: RefObject<FocusTarget | null>;
} | undefined)[], options?: FocusOptions): void;
export declare function tabDirection(node: {
    closest(selector: string): ParentNode | null;
}): string | undefined;
export {};
//# sourceMappingURL=roving-focus.d.ts.map