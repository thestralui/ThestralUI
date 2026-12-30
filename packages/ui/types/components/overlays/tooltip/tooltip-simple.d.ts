import type { YStackProps } from '../../layout/stack/index.js';
import * as React from 'react';
import type { TooltipProps } from './tooltip.parts.js';
export type TooltipSimpleProps = TooltipProps & {
    disabled?: boolean;
    /** arrow size in px */
    size?: number;
    label?: React.ReactNode;
    children?: React.ReactNode;
    contentProps?: YStackProps;
};
export declare const TooltipSimple: React.FC<TooltipSimpleProps>;
//# sourceMappingURL=tooltip-simple.d.ts.map