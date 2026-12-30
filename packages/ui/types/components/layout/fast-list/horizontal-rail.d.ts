import type { ScrollHost } from './fast-list.types.js';
import type { FastListProps } from './fast-list.shared.js';
import { type ReactElement, type Ref } from 'react';
type ScrollRef = Ref<ScrollHost>;
export declare function HorizontalRail({ children, controls, direction, }: {
    children: ReactElement<{
        refScrollView?: ScrollRef;
    }>;
    controls: NonNullable<FastListProps<unknown>['scrollControls']>;
    direction: 'ltr' | 'rtl';
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=horizontal-rail.d.ts.map