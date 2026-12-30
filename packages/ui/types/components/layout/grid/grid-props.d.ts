import type { GetProps, ThestralUIElement } from '../../../styling/types/types.js';
import type { ContentContainer } from '../stack/content-container.js';
export type ResponsiveGridProps = Omit<GetProps<typeof ContentContainer>, 'gap'> & {
    ref?: React.Ref<ThestralUIElement>;
    /** The minimum preferred column width, in layout points. */
    minColumnWidth?: number;
    /** The space between adjacent cells, in layout points. */
    gap?: number;
};
//# sourceMappingURL=grid-props.d.ts.map