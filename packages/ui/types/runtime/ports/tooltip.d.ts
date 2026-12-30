import type { ComponentRef } from 'react';
export declare let observeTooltipScroll: (trigger: ComponentRef<'button'> | null, close: () => void) => () => void | undefined;
export declare function bindTooltip(host: {
    observeTooltipScroll: typeof observeTooltipScroll;
}): void;
//# sourceMappingURL=tooltip.d.ts.map