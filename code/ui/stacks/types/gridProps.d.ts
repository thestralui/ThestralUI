import type { GetProps, ThestralUIElement } from '@thestralui/core';
import type { ContentContainer } from './ContentContainer.js';
export type ResponsiveGridProps = Omit<GetProps<typeof ContentContainer>, 'gap'> & {
    ref?: React.Ref<ThestralUIElement>;
    /** The minimum preferred column width, in layout points. */
    minColumnWidth?: number;
    /** The space between adjacent cells, in layout points. */
    gap?: number;
};
//# sourceMappingURL=gridProps.d.ts.map