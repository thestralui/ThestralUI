import type { LegendListProps } from '@legendapp/list/react';
import { type ReactElement } from 'react';
import type { FastListProps } from './shared.js';
type ScrollRef = NonNullable<LegendListProps<unknown>['refScrollView']>;
export declare function HorizontalRail({ children, controls, direction, }: {
    children: ReactElement<{
        refScrollView?: ScrollRef;
    }>;
    controls: NonNullable<FastListProps<unknown>['scrollControls']>;
    direction: 'ltr' | 'rtl';
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=HorizontalRail.d.ts.map