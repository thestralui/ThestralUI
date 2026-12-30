import { type ReactNode } from 'react';
/** Bound expanded native hit regions to each row, including its share of the inter-row space. */
export declare function DisclosureRows({ children, spacing, rowSpacing, wrap, }: {
    children: ReactNode;
    spacing?: number;
    /** Vertical gap for wrapped lines when each action already reserves a full touch target. */
    rowSpacing?: number;
    /** Allow complete actions to share a line when there is room for their touch targets. */
    wrap?: boolean;
}): import("react").JSX.Element;
//# sourceMappingURL=disclosure-rows.d.ts.map