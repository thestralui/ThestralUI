import type { GlassButtonProps } from './types.js';
export type SystemFilterChipProps = GlassButtonProps & {
    title: string;
    /** Place a disclosure after the label, retaining an optional leading symbol. */
    disclosure?: boolean;
};
/** A compact filled capsule with the standard button hit target and native menu support. */
export declare function SystemFilterChip({ disclosure, systemImage, compactHeight, ...props }: SystemFilterChipProps): import("react").JSX.Element;
//# sourceMappingURL=SystemFilterChip.d.ts.map