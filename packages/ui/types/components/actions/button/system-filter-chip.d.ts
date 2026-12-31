import type { GlassButtonProps } from '../../surfaces/glass/glass.types.js';
export type SystemFilterChipProps = Omit<GlassButtonProps, 'native'> & {
    title: string;
    /** Place a disclosure after the label, retaining an optional leading symbol. */
    disclosure?: boolean;
};
/** A compact filled capsule with the standard button hit target and native menu support. */
export declare function SystemFilterChip({ disclosure, systemImage, compactHeight, ...props }: SystemFilterChipProps): import("react").JSX.Element;
//# sourceMappingURL=system-filter-chip.d.ts.map