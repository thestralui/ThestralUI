import type { ComponentType, ReactNode } from 'react';
export interface ReaderRevealGroupProps {
    children?: ReactNode;
    /** On Android, keep a fitting group visible on selection. In oversized
     * groups reveal the start with a newly focused row when they fit.
     * An oversized first action opens at its leading edge on fresh focus. */
    revealFromStart?: boolean;
    /** Let an Android reader reveal end between complete rows where space permits. */
    keepRowsVisible?: boolean;
}
type ReaderHost = ComponentType<ReaderRevealGroupProps & {
    accessible: boolean;
    collapsable: boolean;
}>;
export declare function createReaderRevealGroup(ReaderGroup: ReaderHost | null, readInset: () => number): ({ children, revealFromStart, keepRowsVisible, }: ReaderRevealGroupProps) => import("react").JSX.Element;
export {};
//# sourceMappingURL=ReaderRevealGroup.d.ts.map