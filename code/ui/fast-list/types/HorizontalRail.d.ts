import type { ListProps } from './legend.js';
import { type ReactElement } from 'react';
import type { FastListProps } from './shared.js';
type ScrollRef = NonNullable<ListProps<unknown>['refScrollView']>;
export declare function HorizontalRail({ children, controls, direction, }: {
    children: ReactElement<{
        refScrollView?: ScrollRef;
    }>;
    controls: NonNullable<FastListProps<unknown>['scrollControls']>;
    direction: 'ltr' | 'rtl';
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=HorizontalRail.d.ts.map